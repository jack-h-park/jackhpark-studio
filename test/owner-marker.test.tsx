import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { NextApiRequest, NextApiResponse } from "next";
import type { NextRouter } from "next/router";
import { JSDOM } from "jsdom";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { AdminShell } from "@/components/admin/layout/AdminShell";
import { AdminGatewayProvider } from "@/lib/admin/gateway-context";
import {
  hasOwnerMarker,
  ownerMarkerCookie,
  syncOwnerProperty,
} from "@/lib/analytics/owner-marker";
import { host } from "@/lib/config";
import { AdminLocaleProvider } from "@/lib/ui-copy/admin/context";
import handler from "@/pages/api/owner-marker";

void describe("the owner marker cookie", () => {
  void test("is read only under its own name and value", () => {
    assert.equal(hasOwnerMarker("a=1; jhp_owner=1; b=2"), true);
    assert.equal(hasOwnerMarker(""), false);
    assert.equal(hasOwnerMarker("x_jhp_owner=1"), false);
    assert.equal(hasOwnerMarker("jhp_owner=0"), false);
    assert.equal(hasOwnerMarker("jhp_owner=10"), false);
  });

  void test("lasts 400 days, or is removed", () => {
    assert.equal(
      ownerMarkerCookie(true, true),
      "jhp_owner=1; Path=/; Max-Age=34560000; SameSite=Lax; Secure",
    );
    assert.equal(
      ownerMarkerCookie(false, false),
      "jhp_owner=; Path=/; Max-Age=0; SameSite=Lax",
    );
  });
});

function client(registered: Record<string, unknown> = {}) {
  const calls: unknown[] = [];
  return {
    calls,
    get_property: (property: string) => registered[property],
    register: (properties: Record<string, unknown>) => {
      calls.push(["register", properties]);
    },
    reset: () => {
      calls.push(["reset"]);
    },
  };
}

void describe("the PostHog property", () => {
  void test("follows the cookie", () => {
    const marked = client();
    syncOwnerProperty(marked, "jhp_owner=1");
    assert.deepEqual(marked.calls, [["register", { site_owner: true }]]);

    const neverMarked = client();
    syncOwnerProperty(neverMarked, "");
    assert.deepEqual(neverMarked.calls, []);
  });

  // The weekly totals sort by person, and a person who ever sent the property
  // stays `own`. Removing the mark therefore starts a new one.
  void test("starts a new visitor when the mark is removed", () => {
    const removed = client({ site_owner: true });
    syncOwnerProperty(removed, "");
    assert.deepEqual(removed.calls, [["reset"]]);
  });

  // Against the real library: the first page view is sent on the next tick, so
  // a property registered right after init must be on it.
  void test("is on the first page view posthog-js sends", async () => {
    // The first page view waits until the document is visible; the local type
    // declaration of jsdom does not list the option.
    const options = {
      url: "https://www.jackhpark.com/",
      pretendToBeVisual: true,
    };
    const dom = new JSDOM("", options);
    const names = [
      "window",
      "document",
      "navigator",
      "location",
      "localStorage",
    ] as const;
    const previous = names.map((name) =>
      Object.getOwnPropertyDescriptor(globalThis, name),
    );
    for (const name of names) {
      Object.defineProperty(globalThis, name, {
        value: name === "window" ? dom.window : dom.window[name],
        configurable: true,
        writable: true,
      });
    }
    // The library leaves timers running, which would keep the test process up.
    const timers: Array<ReturnType<typeof setTimeout>> = [];
    const { setTimeout: realTimeout, setInterval: realInterval } = globalThis;
    globalThis.setTimeout = ((...args: Parameters<typeof realTimeout>) => {
      const timer = realTimeout(...args);
      timers.push(timer);
      return timer;
    }) as typeof setTimeout;
    globalThis.setInterval = ((...args: Parameters<typeof realInterval>) => {
      const timer = realInterval(...args);
      timers.push(timer);
      return timer;
    }) as typeof setInterval;
    try {
      const { posthog } = await import("posthog-js");
      const sent: Array<{ event: string; owner: unknown; id: unknown }> = [];
      posthog.init("phc_test", {
        // posthog-js takes jsdom for a bot and would drop the event.
        opt_out_useragent_filter: true,
        api_host: "http://127.0.0.1:9",
        persistence: "memory",
        advanced_disable_decide: true,
        disable_session_recording: true,
        disable_external_dependency_loading: true,
        before_send: (captured) => {
          if (captured) {
            sent.push({
              event: captured.event,
              owner: captured.properties.site_owner,
              id: captured.properties.distinct_id,
            });
          }
          return null;
        },
      });
      // A browser that was marked and has since had the mark removed.
      posthog.register({ site_owner: true });
      const before = posthog.get_distinct_id();
      syncOwnerProperty(posthog, "");
      assert.notEqual(posthog.get_distinct_id(), before);
      syncOwnerProperty(posthog, "jhp_owner=1");
      await new Promise((resolve) => setTimeout(resolve, 50));

      const views = sent.filter((item) => item.event === "$pageview");
      assert.deepEqual(
        views.map((item) => item.owner),
        [true],
      );
      assert.notEqual(views[0]?.id, before);
    } finally {
      globalThis.setTimeout = realTimeout;
      globalThis.setInterval = realInterval;
      for (const timer of timers) clearTimeout(timer);
      for (const [index, name] of names.entries()) {
        const descriptor = previous[index];
        if (descriptor) Object.defineProperty(globalThis, name, descriptor);
        else Reflect.deleteProperty(globalThis, name);
      }
      dom.window.close();
    }
  });
});

function call(method: string, query: Record<string, string> = {}) {
  const headers: Record<string, string> = {};
  let status = 200;
  let body = "";
  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
      return this;
    },
    status(code: number) {
      status = code;
      return this;
    },
    send(value: string) {
      body = value;
      return this;
    },
    end() {
      return this;
    },
  } as unknown as NextApiResponse;
  handler({ method, query } as unknown as NextApiRequest, res);
  return { headers, status, body };
}

void describe("GET /api/owner-marker", () => {
  void test("marks the browser and offers the way back", () => {
    const { headers, status, body } = call("GET");
    assert.equal(status, 200);
    assert.match(headers["set-cookie"] ?? "", /^jhp_owner=1; /);
    assert.equal(headers["cache-control"], "no-store");
    assert.equal(headers["x-robots-tag"], "noindex");
    assert.match(headers["content-type"] ?? "", /^text\/html/);
    assert.match(body, /href="\/api\/owner-marker\?action=remove"/);
    assert.match(body, /href="\/"/);
  });

  void test("removes the mark", () => {
    const { headers, body } = call("GET", { action: "remove" });
    assert.match(headers["set-cookie"] ?? "", /^jhp_owner=; .*Max-Age=0/);
    assert.match(body, /href="\/api\/owner-marker"/);
  });

  void test("answers no other method and sets nothing", () => {
    const { headers, status } = call("POST");
    assert.equal(status, 405);
    assert.equal(headers.allow, "GET");
    assert.equal(headers["set-cookie"], undefined);
  });
});

function shell(viaGateway: boolean, locale: "en" | "ko") {
  const router = {
    pathname: "/admin/documents",
    asPath: "/admin/documents",
    query: {},
    events: { on() {}, off() {}, emit() {} },
  } as unknown as NextRouter;
  return renderToStaticMarkup(
    <RouterContext.Provider value={router}>
      <AdminLocaleProvider locale={locale}>
        <AdminGatewayProvider viaGateway={viaGateway}>
          <AdminShell section="documents" page="Documents">
            <p>content</p>
          </AdminShell>
        </AdminGatewayProvider>
      </AdminLocaleProvider>
    </RouterContext.Provider>,
  );
}

void describe("Admin's link to mark a browser", () => {
  for (const viaGateway of [true, false]) {
    for (const [locale, label] of [
      ["en", "Mark this browser as mine"],
      ["ko", "이 브라우저를 내 것으로 표시"],
    ] as const) {
      void test(`${viaGateway ? "gateway" : "public"} shell, ${locale}`, () => {
        const doc = new JSDOM(shell(viaGateway, locale)).window.document;
        const link = [...doc.querySelectorAll("a")].find(
          (anchor) => anchor.textContent === label,
        );
        // `host` is the public site's address outside development.
        assert.equal(link?.getAttribute("href"), `${host}/api/owner-marker`);
        assert.equal(link?.getAttribute("target"), "_blank");
      });
    }
  }
});
