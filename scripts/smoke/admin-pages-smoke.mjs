/**
 * Checks who can open Admin, without using any credential.
 *
 *   default             the public address: everything is refused to a visitor
 *   SMOKE_VIA_GATEWAY=1 the private gateway, run from the owner's device:
 *                       pages and APIs open without signing in
 */
const viaGateway = process.env.SMOKE_VIA_GATEWAY === "1";
const baseUrl =
  process.env.SMOKE_BASE_URL ||
  (viaGateway ? "https://dotcom.jackpark.me" : "http://localhost:3000");

const PAGES = [
  "/admin/ingestion",
  "/admin/documents",
  "/admin/interview-bank",
  "/admin/chat-config",
];
const API = "/api/admin/ingestion-runs";

const FORGED = { "x-admin-gateway-secret": "forged".repeat(10) };

const opens = (response) => response.status === 200;
const redirectsToSignIn = (response) =>
  response.status === 307 &&
  (response.headers.get("location") ?? "").includes("/admin/sign-in");
const isUnauthorized = (response) => response.status === 401;

const checks = viaGateway
  ? [...PAGES, API].map((path) => ({ path, expected: opens }))
  : [
      { path: "/admin/sign-in", expected: opens },
      ...[undefined, FORGED].flatMap((headers) => [
        ...PAGES.map((path) => ({
          path,
          headers,
          expected: redirectsToSignIn,
        })),
        { path: API, headers, expected: isUnauthorized },
      ]),
    ];

const results = await Promise.all(
  checks.map(async ({ path, headers, expected }) => {
    const label = headers ? `${path} (forged gateway header)` : path;
    try {
      const response = await fetch(new URL(path, baseUrl), {
        headers: { "User-Agent": "admin-pages-smoke", ...headers },
        redirect: "manual",
      });
      return { label, ok: expected(response), detail: response.status };
    } catch (error) {
      return { label, ok: false, detail: String(error) };
    }
  }),
);

for (const { label, ok, detail } of results) {
  console.log(`[smoke] ${ok ? "ok" : "FAILED"} ${label} ${detail}`);
}
if (results.some(({ ok }) => !ok)) process.exitCode = 1;
