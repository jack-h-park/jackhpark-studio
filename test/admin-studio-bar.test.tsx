import type { IncomingMessage } from "node:http";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import vm from "node:vm";

import type { NextRouter } from "next/router";
import { JSDOM } from "jsdom";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";

import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGatewayProvider } from "@/lib/admin/gateway-context";
import { readAdminLocale } from "@/lib/admin/request-locale";
import {
  readPreference,
  THEME_NOFLASH_SCRIPT,
  THEME_PREFERENCE_KEY,
  writePreference,
} from "@/lib/theme";

const repoRoot = path.resolve(import.meta.dirname, "..");
const SECRET = "s".repeat(40);
const GLOBALS = [
  "window",
  "self",
  "document",
  "navigator",
  "Node",
  "HTMLElement",
  "MutationObserver",
  "CustomEvent",
  "fetch",
  "IS_REACT_ACT_ENVIRONMENT",
] as const;

const DIRECTORY = {
  version: 7,
  groups: {
    operations: { en: "Operations", ko: "운영" },
    external: { en: "External tools", ko: "외부 도구" },
  },
  services: [
    {
      id: "dotcom",
      name: { en: "jackhpark.com Admin", ko: "jackhpark.com Admin" },
      url: "https://dotcom.jackpark.me",
      group: "operations",
    },
    {
      id: "example",
      name: { en: "Example app", ko: "예시 앱" },
      url: "https://example.jackpark.me",
      group: "operations",
    },
  ],
};

const noop = () => {};

let dom: JSDOM;
let root: Root;
let previous: Array<PropertyDescriptor | undefined>;
let replaced: string[];

function setUp(url: string, fetchImpl: () => Promise<unknown>) {
  dom = new JSDOM('<div id="root"></div>', { url });
  previous = GLOBALS.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key),
  );
  const realm = dom.window as unknown as Record<string, unknown>;
  const values: Record<(typeof GLOBALS)[number], unknown> = {
    window: dom.window,
    self: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    Node: realm.Node,
    HTMLElement: realm.HTMLElement,
    MutationObserver: realm.MutationObserver,
    CustomEvent: realm.CustomEvent,
    fetch: fetchImpl,
    IS_REACT_ACT_ENVIRONMENT: true,
  };
  for (const key of GLOBALS) {
    Object.defineProperty(globalThis, key, {
      value: values[key],
      configurable: true,
      writable: true,
    });
  }
  replaced = [];
  root = createRoot(dom.window.document.getElementById("root")!);
}

async function tearDown() {
  await act(async () => root.unmount());
  dom.window.close();
  for (const [index, key] of GLOBALS.entries()) {
    const descriptor = previous[index];
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }
}

async function mount(viaGateway: boolean) {
  const router = {
    pathname: "/admin/documents",
    asPath: "/admin/documents",
    query: {},
    events: { on: noop, off: noop, emit: noop },
    replace: async (to: string) => {
      replaced.push(to);
      return true;
    },
    prefetch: async () => {},
  } as unknown as NextRouter;
  await act(async () =>
    root.render(
      <RouterContext.Provider value={router}>
        <AdminGatewayProvider viaGateway={viaGateway}>
          <AdminShell section="documents" page="Documents">
            <p>content</p>
          </AdminShell>
        </AdminGatewayProvider>
      </RouterContext.Provider>,
    ),
  );
  return dom.window.document;
}

const ok = async () => ({ ok: true, json: async () => DIRECTORY });

void describe("Admin through the private gateway", () => {
  beforeEach(() => setUp("https://dotcom.jackpark.me/admin/documents", ok));
  afterEach(tearDown);

  void test("shows the Studio app bar with the app list, and no Sign out", async () => {
    const doc = await mount(true);
    const bar = doc.querySelector(".jhp-nav");
    assert.ok(bar);
    assert.equal(
      bar.querySelector(".jhp-nav__home")?.getAttribute("href"),
      "https://www.jackpark.me",
    );
    assert.equal(
      bar.querySelector(".jhp-nav__current")?.textContent,
      "jackhpark.com Admin",
    );
    assert.equal(bar.querySelector(".jhp-nav__page")?.textContent, "Documents");
    assert.ok(bar.querySelector('a[href="https://example.jackpark.me"]'));
    assert.doesNotMatch(doc.body.textContent ?? "", /Sign out/);
    assert.ok(doc.querySelector('nav[aria-label="Admin sections"]'));
  });

  void test("stores the language for every app and re-reads the page", async () => {
    const doc = await mount(true);
    await act(async () =>
      doc.querySelector<HTMLInputElement>('input[value="ko"]')?.click(),
    );
    assert.match(dom.window.document.cookie, /jhp_lang=ko/);
    assert.deepEqual(replaced, ["/admin/documents"]);
    const shared = dom.cookieJar.getCookiesSync("https://pm.jackpark.me/");
    assert.ok(shared.some((c) => c.key === "jhp_lang" && c.value === "ko"));
  });

  void test("drops a language cookie an earlier version left on this host only", async () => {
    dom.window.document.cookie = "jhp_lang=ko; path=/";
    dom.window.document.cookie =
      "jhp_lang=en; Domain=jackpark.me; path=/; Secure";
    await mount(true);
    assert.equal(dom.window.document.cookie, "jhp_lang=en");
  });
});

void describe("Admin when the app list cannot be read", () => {
  beforeEach(() =>
    setUp("https://dotcom.jackpark.me/admin/documents", async () => ({
      ok: false,
      json: async () => ({}),
    })),
  );
  afterEach(tearDown);

  void test("keeps the bar, its name and a way to the Launcher", async () => {
    const doc = await mount(true);
    assert.equal(
      doc.querySelector(".jhp-nav__current")?.textContent,
      "jackhpark.com Admin",
    );
    const panel = doc.querySelector("#jhp-app-links");
    assert.match(panel?.textContent ?? "", /could not be loaded/);
    assert.ok(panel?.querySelector('a[href="https://www.jackpark.me"]'));
  });
});

void describe("Admin on the public domain", () => {
  let requests = 0;
  beforeEach(() => {
    requests = 0;
    setUp("https://www.jackhpark.com/admin/documents", async () => {
      requests += 1;
      return ok();
    });
  });
  afterEach(tearDown);

  void test("keeps its own shell and never asks for the app list", async () => {
    const doc = await mount(false);
    assert.equal(doc.querySelector(".jhp-nav"), null);
    assert.match(doc.body.textContent ?? "", /Sign out/);
    assert.equal(requests, 0);
  });
});

function via(headers: IncomingMessage["headers"]): boolean {
  return readAdminLocale({ headers }).adminViaGateway;
}

void describe("how the server decides", () => {
  const env = { ...process.env };
  beforeEach(() => {
    process.env.ADMIN_GATEWAY_SECRET = SECRET;
    process.env.ADMIN_GOOGLE_EMAIL = "owner@example.com";
  });
  afterEach(() => {
    process.env = { ...env };
  });
  void test("only a valid secret selects the gateway shell", () => {
    assert.equal(via({ "x-admin-gateway-secret": SECRET }), true);
    assert.equal(via({ "x-admin-gateway-secret": "wrong" }), false);
    assert.equal(via({ host: "dotcom.jackpark.me" }), false);
  });

  void test("every Admin page passes the decision on", () => {
    const pages = readdirSync(path.join(repoRoot, "pages/admin"), {
      recursive: true,
      encoding: "utf8",
    }).filter((file) => file.endsWith(".tsx"));
    for (const file of pages) {
      const source = readFileSync(
        path.join(repoRoot, "pages/admin", file),
        "utf8",
      );
      if (source.includes("readAdminLocale(")) {
        assert.match(source, /adminViaGateway[,\s}]/, file);
      }
    }
  });
});

void describe("the theme on a jackpark.me host", () => {
  beforeEach(() => setUp("https://dotcom.jackpark.me/admin/documents", ok));
  afterEach(tearDown);

  void test("is the cookie every app shares, not this origin's storage", () => {
    dom.window.localStorage.setItem(THEME_PREFERENCE_KEY, "light");
    assert.equal(readPreference(), "system");
    writePreference("dark");
    assert.equal(readPreference(), "dark");
    const shared = dom.cookieJar.getCookiesSync("https://pm.jackpark.me/");
    assert.ok(shared.some((c) => c.key === "jhp_theme" && c.value === "dark"));
  });
});

function classesAfter(url: string, cookie: string, stored: string) {
  const page = new JSDOM("<body></body>", {
    url,
    runScripts: "outside-only",
  });
  page.window.document.cookie = cookie;
  page.window.localStorage.setItem(THEME_PREFERENCE_KEY, stored);
  Object.assign(page.window, {
    matchMedia: (media: string) => ({ media, matches: false }),
  });
  vm.runInContext(THEME_NOFLASH_SCRIPT, page.getInternalVMContext());
  const { className } = page.window.document.body;
  page.window.close();
  return className;
}

void describe("the pre-paint script", () => {
  void test("reads the cookie on jackpark.me and storage elsewhere", () => {
    const cookie = "jhp_theme=dark; path=/";
    assert.match(
      classesAfter("https://dotcom.jackpark.me/admin", cookie, "light"),
      /dark-mode/,
    );
    assert.match(
      classesAfter("https://www.jackhpark.com/", cookie, "light"),
      /light-mode/,
    );
    assert.match(
      classesAfter("https://notjackpark.me/", cookie, "light"),
      /light-mode/,
    );
  });
});
