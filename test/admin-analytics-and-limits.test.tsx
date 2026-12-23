import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import { JSDOM } from "jsdom";
import { act } from "react";
import { createRoot } from "react-dom/client";

import { useSiteAnalytics } from "../components/analytics/SiteAnalytics";
import { withIngestionDeadline } from "../lib/admin/ingestion-deadline";

type Handler = (url: string) => void;

function Probe({
  enabled,
  events,
}: {
  enabled: boolean;
  events: { on: (name: string, handler: Handler) => void; off: () => void };
}) {
  useSiteAnalytics(events as never, true, enabled);
  return null;
}

async function mountedState(enabled: boolean) {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost/" });
  const keys = ["window", "document", "IS_REACT_ACT_ENVIRONMENT"] as const;
  const previous = keys.map((key) =>
    Object.getOwnPropertyDescriptor(globalThis, key),
  );
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  let subscriptions = 0;
  const events = { on: () => (subscriptions += 1), off: () => {} };
  const root = createRoot(dom.window.document.getElementById("root")!);
  try {
    await act(async () =>
      root.render(<Probe enabled={enabled} events={events as never} />),
    );
    return subscriptions;
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [index, key] of keys.entries()) {
      const descriptor = previous[index];
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
}

void test("disabled analytics subscribes to no page views", async () => {
  assert.equal(await mountedState(true), 2);
  assert.equal(await mountedState(false), 0);
});

void test("the app and the document leave Admin out of analytics", async () => {
  const [app, document] = await Promise.all([
    readFile("pages/_app.tsx", "utf8"),
    readFile("pages/_document.tsx", "utf8"),
  ]);
  assert.match(app, /useSiteAnalytics\(router\.events, true, !onAdmin\)/);
  assert.match(
    document,
    /\{!this\.props\.onAdmin && <GoogleAnalyticsBootstrap \/>\}/,
  );
});

void test("a manual run stops starting pages before the function limit", async () => {
  const route = await readFile("pages/api/admin/manual-ingest.ts", "utf8");
  const seconds = Number(/maxDuration: (\d+)/.exec(route)?.[1]);
  assert.equal(seconds, 800);

  const request = withIngestionDeadline(
    { mode: "notion_page" as const },
    1_000_000,
  );
  const allowed = request.deadlineAt - 1_000_000;
  assert.ok(allowed < seconds * 1000, "must end before the function is killed");
  assert.ok(
    allowed > seconds * 1000 * 0.9,
    "must use most of the time allowed",
  );
  assert.equal(request.mode, "notion_page");
});
