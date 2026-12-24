import assert from "node:assert/strict";
import test from "node:test";

import type { NextApiRequest, NextApiResponse } from "next";
import { build } from "esbuild";
import { NextRequest } from "next/server";

import {
  ADMIN_GATEWAY_ORIGIN,
  ADMIN_GATEWAY_SECRET_HEADER,
  resolveAdminGatewayActor,
} from "@/lib/admin/gateway-auth";

import { middleware } from "../middleware";

const SECRET = "a".repeat(64);
const PREVIOUS = "b".repeat(64);
const EMAIL = "admin@example.com";

type AdminAuthModule = {
  requireAdminApiAccess(
    req: NextApiRequest,
    res: NextApiResponse,
  ): Promise<{ actorEmail: string; requestId: string; via: string } | null>;
  requireSameOriginMutation(req: NextApiRequest, res: NextApiResponse): boolean;
  auditAdminMutation(input: unknown): void;
  audits: { name: string; data: Record<string, unknown> }[];
};

/** The real module with only the Google session and the log sink replaced. */
async function loadAdminAuth(sessionEmail?: string): Promise<AdminAuthModule> {
  const modules: Record<string, string> = {
    "next-auth/next": `export async function getServerSession(){return ${JSON.stringify(
      sessionEmail ? { user: { email: sessionEmail } } : null,
    )};}`,
    "@/lib/server/auth": "export const authOptions={};",
    "@/lib/logging/logger":
      "export const dbLogger={info:(name,data)=>audits.push({name,data})};",
  };
  const result = await build({
    entryPoints: ["lib/server/admin-auth.ts"],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    banner: {
      js: `const audits=[]; /* ${sessionEmail ?? "no session"} */`,
    },
    footer: { js: "export {audits};" },
    plugins: [
      {
        name: "admin-auth-boundaries",
        setup(b) {
          b.onResolve({ filter: /.*/ }, (a) =>
            modules[a.path]
              ? { path: a.path, namespace: "fixture" }
              : undefined,
          );
          b.onLoad({ filter: /.*/, namespace: "fixture" }, (a) => ({
            contents: modules[a.path],
            loader: "js",
          }));
        },
      },
    ],
  });
  return (await import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
  )) as AdminAuthModule;
}

const adminAuth = await loadAdminAuth();

type Env = Record<string, string | undefined>;

const ENV_KEYS = [
  "ADMIN_GATEWAY_SECRET",
  "ADMIN_GATEWAY_SECRET_PREVIOUS",
  "ADMIN_GOOGLE_EMAIL",
  "NEXTAUTH_SECRET",
] as const;

async function withEnv(env: Env, run: () => Promise<void> | void) {
  const saved = ENV_KEYS.map((key) => [key, process.env[key]] as const);
  for (const key of ENV_KEYS) {
    if (env[key] === undefined) delete process.env[key];
    else process.env[key] = env[key];
  }
  try {
    await run();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const configured: Env = {
  ADMIN_GATEWAY_SECRET: SECRET,
  ADMIN_GOOGLE_EMAIL: EMAIL,
  NEXTAUTH_SECRET: "test-session-secret",
};

function apiRequest(headers: Record<string, string>): NextApiRequest {
  return { headers, cookies: {}, query: {} } as unknown as NextApiRequest;
}

function apiResponse() {
  const state: { status: number | null } = { status: null };
  const res = {
    status(code: number) {
      state.status = code;
      return res;
    },
    json() {
      return res;
    },
    getHeader() {},
    setHeader() {
      return res;
    },
  };
  return { res: res as unknown as NextApiResponse, state };
}

function mutationStatus(headers: Record<string, string>) {
  const { res, state } = apiResponse();
  const allowed = adminAuth.requireSameOriginMutation(
    apiRequest({
      host: "www.jackhpark.com",
      "x-forwarded-proto": "https",
      ...headers,
    }),
    res,
  );
  return { allowed, status: state.status };
}

void test("the current gateway secret resolves to the administrator", () => {
  assert.equal(resolveAdminGatewayActor(SECRET, configured), EMAIL);
});

void test("the previous gateway secret is accepted during rotation", () => {
  const env = { ...configured, ADMIN_GATEWAY_SECRET_PREVIOUS: PREVIOUS };
  assert.equal(resolveAdminGatewayActor(PREVIOUS, env), EMAIL);
  assert.equal(resolveAdminGatewayActor(PREVIOUS, configured), null);
});

void test("a wrong, truncated, extended or absent secret is refused", () => {
  for (const value of [
    PREVIOUS,
    SECRET.slice(1),
    `${SECRET}a`,
    "",
    undefined,
    null,
  ]) {
    assert.equal(resolveAdminGatewayActor(value, configured), null);
  }
});

void test("gateway access is off when the setting is unset, empty or short", () => {
  for (const setting of [undefined, "", "short"]) {
    const env = { ...configured, ADMIN_GATEWAY_SECRET: setting };
    // The gateway sends an empty header when its own variable is unset.
    for (const header of ["", setting, SECRET]) {
      assert.equal(resolveAdminGatewayActor(header, env), null);
    }
  }
});

void test("gateway access needs a configured administrator", () => {
  assert.equal(
    resolveAdminGatewayActor(SECRET, {
      ...configured,
      ADMIN_GOOGLE_EMAIL: undefined,
    }),
    null,
  );
});

void test("middleware admits a gateway request to pages and APIs", () =>
  withEnv(configured, async () => {
    for (const path of ["/admin/ingestion", "/api/admin/ingestion-runs"]) {
      const response = await middleware(
        new NextRequest(`https://www.jackhpark.com${path}`, {
          headers: { [ADMIN_GATEWAY_SECRET_HEADER]: SECRET },
        }),
      );
      assert.equal(response.headers.get("x-middleware-next"), "1", path);
    }
  }));

void test("middleware sends a forged gateway request to Google sign-in", () =>
  withEnv(configured, async () => {
    const headers = { [ADMIN_GATEWAY_SECRET_HEADER]: "forged" };
    const page = await middleware(
      new NextRequest("https://www.jackhpark.com/admin/ingestion", { headers }),
    );
    assert.equal(page.status, 307);
    assert.match(page.headers.get("location") ?? "", /\/admin\/sign-in\?/);

    const api = await middleware(
      new NextRequest("https://www.jackhpark.com/api/admin/ingestion-runs", {
        headers,
      }),
    );
    assert.equal(api.status, 401);
  }));

void test("the API check admits the gateway and records how the actor came in", () =>
  withEnv(configured, async () => {
    const { res, state } = apiResponse();
    const access = await adminAuth.requireAdminApiAccess(
      apiRequest({ [ADMIN_GATEWAY_SECRET_HEADER]: SECRET }),
      res,
    );
    assert.equal(state.status, null);
    assert.equal(access?.actorEmail, EMAIL);
    assert.equal(access?.via, "gateway");
    adminAuth.auditAdminMutation({
      ...access,
      action: "start",
      target: "fixture",
      result: "success",
    });
    const audit = adminAuth.audits.at(-1);
    assert.equal(audit?.data.via, "gateway");
    assert.ok(!JSON.stringify(audit).includes(SECRET));
  }));

void test("the API check still admits a Google session, and nobody else", () =>
  withEnv(configured, async () => {
    const google = await loadAdminAuth(EMAIL);
    const access = await google.requireAdminApiAccess(
      apiRequest({}),
      apiResponse().res,
    );
    assert.equal(access?.via, "google");

    const { res, state } = apiResponse();
    assert.equal(
      await adminAuth.requireAdminApiAccess(
        apiRequest({ [ADMIN_GATEWAY_SECRET_HEADER]: "forged" }),
        res,
      ),
      null,
    );
    assert.equal(state.status, 401);
  }));

void test("the gateway address is the one the private gateway serves", () => {
  assert.equal(ADMIN_GATEWAY_ORIGIN, "https://dotcom.jackpark.me");
});

void test("a gateway mutation must carry exactly the gateway origin", () =>
  withEnv(configured, () => {
    const gateway = { [ADMIN_GATEWAY_SECRET_HEADER]: SECRET };
    assert.deepEqual(
      mutationStatus({ ...gateway, origin: ADMIN_GATEWAY_ORIGIN }),
      { allowed: true, status: null },
    );
    const refused: Record<string, string>[] = [
      {}, // The device is the credential, so a missing Origin proves nothing.
      { origin: "null" },
      { origin: "https://pm.jackpark.me" },
      { origin: "https://admin.jackpark.me" },
      { origin: "https://www.jackhpark.com" },
      { origin: `${ADMIN_GATEWAY_ORIGIN}.example.com` },
      { origin: ADMIN_GATEWAY_ORIGIN, "sec-fetch-site": "cross-site" },
    ];
    for (const headers of refused) {
      assert.deepEqual(
        mutationStatus({ ...gateway, ...headers }),
        { allowed: false, status: 403 },
        JSON.stringify(headers),
      );
    }
  }));

void test("without the gateway secret the origin rule is unchanged", () =>
  withEnv(configured, () => {
    assert.equal(mutationStatus({}).allowed, true);
    assert.equal(
      mutationStatus({ origin: "https://www.jackhpark.com" }).allowed,
      true,
    );
    assert.equal(mutationStatus({ origin: ADMIN_GATEWAY_ORIGIN }).status, 403);
  }));
