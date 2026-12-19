import assert from "node:assert/strict";
import test from "node:test";

import { JSDOM } from "jsdom";
import { act, type ReactElement, useState } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";

import type {
  DatasetSnapshotOverview,
  SystemHealthOverview,
} from "@/lib/admin/ingestion-types";
import { ResetChangesControl } from "@/components/admin/chat-config/ResetChangesControl";
import { DatasetSnapshotSection } from "@/components/admin/ingestion/DatasetSnapshotSection";
import { LifecycleSummarySection } from "@/components/admin/ingestion/LifecycleSummarySection";
import { RagDocumentsOverview } from "@/components/admin/ingestion/RagDocumentsOverview";
import { SystemHealthSection } from "@/components/admin/ingestion/SystemHealthSection";
import { AdminLoadAlert } from "@/components/admin/states/AdminLoadAlert";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  summarizeReadFailures,
  toReadFailure,
} from "@/lib/admin/read-failures";
import { adminCatalog } from "@/lib/ui-copy/admin";

const en = adminCatalog.en;
const HOUR = 60 * 60 * 1000;

const dom = new JSDOM("<!doctype html><html><body></body></html>");
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  IS_REACT_ACT_ENVIRONMENT: true,
});

async function render(element: ReactElement) {
  const container = dom.window.document.createElement("div");
  dom.window.document.body.append(container);
  const root = createRoot(container);
  await act(async () => {
    root.render(<TooltipProvider>{element}</TooltipProvider>);
  });
  return {
    container,
    async cleanup() {
      await act(async () => root.unmount());
      container.remove();
    },
  };
}

function staticRender(element: ReactElement): Element {
  const host = dom.window.document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <TooltipProvider>{element}</TooltipProvider>,
  );
  return host;
}

function text(node: Element | null): string {
  return (node?.textContent ?? "").replaceAll(/\s+/g, " ").trim();
}

function tileByLabel(container: Element, label: string): Element {
  const labelNode = [...container.querySelectorAll(".ai-stat__label")].find(
    (node) => text(node) === label,
  );
  assert.ok(labelNode, `tile "${label}" is rendered`);
  const tile = labelNode.closest(".ai-stat");
  assert.ok(tile);
  return tile;
}

function valueOf(tile: Element): string {
  return text(tile.querySelector(".ai-stat__value"));
}

function makeHealth(
  overrides: Partial<SystemHealthOverview> = {},
): SystemHealthOverview {
  return {
    runId: "run-1",
    status: "success",
    startedAt: "2026-12-03T07:00:00Z",
    endedAt: "2026-12-03T07:05:00Z",
    durationMs: 300_000,
    errorCount: 0,
    documentsSkipped: 0,
    queueDepth: null,
    retryCount: null,
    pendingRuns: null,
    lastFailureRunId: null,
    lastFailureAt: null,
    lastFailureStatus: null,
    snapshotCapturedAt: null,
    freshness: {
      state: "fresh",
      ageMs: 5 * HOUR,
      expectedIntervalMs: 24 * HOUR,
    },
    ...overrides,
  };
}

// --- Item 16 ---------------------------------------------------------------

void test("AdminLoadAlert announces the failure with a retry and hidden details", async () => {
  let retried = 0;
  const view = await render(
    <AdminLoadAlert
      title="Couldn't load documents"
      hint="The documents table didn't answer."
      details={["42P01: relation does not exist"]}
      onRetry={() => {
        retried += 1;
      }}
    />,
  );
  const alert = view.container.querySelector('[role="alert"]');
  assert.ok(alert, "role=alert is present");
  assert.match(text(alert), /Couldn't load documents/);
  assert.doesNotMatch(text(alert), /No documents found/);
  const details = alert.querySelector("details");
  assert.ok(details, "technical reason sits behind a disclosure");
  assert.equal(details.open, false);
  assert.match(text(details), /42P01/);
  const retry = [...alert.querySelectorAll("button")].find(
    (b) => text(b) === "Retry",
  );
  assert.ok(retry);
  await act(async () => retry.click());
  assert.equal(retried, 1);
  await view.cleanup();
});

void test("a partial failure renders as an alert naming what did not load", async () => {
  const summary = summarizeReadFailures(
    [toReadFailure("Lifecycle counts", { message: "timeout" }, en)],
    4,
    "ingestion data",
    en,
  );
  assert.equal(summary.kind, "partial");
  const view = await render(
    <AdminLoadAlert
      title={summary.title}
      hint={summary.hint}
      details={summary.details}
    />,
  );
  const alert = view.container.querySelector('[role="alert"]');
  assert.match(text(alert), /Some ingestion data couldn't be loaded/);
  assert.match(text(alert), /Not loaded: Lifecycle counts/);
  await view.cleanup();
});

void test("lifecycle counts that failed to load are unknown, not zero", async () => {
  const view = await render(
    <LifecycleSummarySection summary={null} recentWindowLabel="7d" />,
  );
  const note = view.container.querySelector('[data-state="unavailable"]');
  assert.ok(note);
  assert.match(text(note), /couldn't be read/);
  assert.equal(view.container.querySelectorAll(".ai-stat").length, 0);
  assert.doesNotMatch(text(view.container), /\b0\b|None|—/);
  await view.cleanup();
});

void test("snapshot history and document counts that failed to load say so", async () => {
  const overview: DatasetSnapshotOverview = {
    latest: null,
    history: [],
    loadFailed: true,
  };
  // Static markup: these panels use next/link, whose effects need a browser.
  const snapshot = staticRender(
    <DatasetSnapshotSection
      overview={overview}
      selectedSnapshotId={null}
      onSelectSnapshot={() => {}}
    />,
  );
  assert.match(text(snapshot), /couldn't be read/);
  assert.doesNotMatch(text(snapshot), /No snapshot records found/);

  const stats = staticRender(<RagDocumentsOverview stats={null} loadFailed />);
  assert.match(text(stats), /Document counts couldn't be read/);
});

// --- Item 17 ---------------------------------------------------------------

void test("a stale latest run shows its age in the warning tone", async () => {
  const view = await render(
    <SystemHealthSection
      health={makeHealth({
        freshness: {
          state: "stale",
          ageMs: 3 * 24 * HOUR,
          expectedIntervalMs: 24 * HOUR,
        },
      })}
    />,
  );
  const tile = tileByLabel(view.container, "Last run");
  const pills = [...tile.querySelectorAll("[data-tone]")].map((pill) => [
    text(pill),
    (pill as HTMLElement).dataset.tone,
  ]);
  assert.deepEqual(pills, [
    ["Success", "success"],
    ["Stale", "warning"],
  ]);
  const delta = tile.querySelector(".ai-stat__delta");
  assert.equal(
    text(delta),
    "Stale: last result 3d ago, runs are expected daily",
  );
  assert.match(delta?.className ?? "", /--ai-warning-text/);
  await view.cleanup();
});

void test("a fresh run carries no stale marker", async () => {
  const view = await render(<SystemHealthSection health={makeHealth()} />);
  const tile = tileByLabel(view.container, "Last run");
  assert.doesNotMatch(text(tile), /Stale/);
  assert.equal(text(tile.querySelector(".ai-stat__delta")), "5h ago");
  await view.cleanup();
});

void test("unknown is a hollow, labelled state rather than a filled pill", async () => {
  const view = await render(
    <SystemHealthSection
      health={makeHealth({
        status: "unknown",
        runId: null,
        startedAt: null,
        endedAt: null,
        errorCount: null,
        freshness: {
          state: "unknown",
          ageMs: null,
          expectedIntervalMs: 24 * HOUR,
        },
      })}
    />,
  );
  const tile = tileByLabel(view.container, "Last run");
  const pill = tile.querySelector("[data-tone]");
  assert.ok(pill);
  assert.equal((pill as HTMLElement).dataset.hollow, "true");
  assert.equal(text(pill), "Unknown");
  assert.match(pill.className, /bg-transparent/);
  assert.doesNotMatch(pill.className, /--ai-pill-bg/);
  assert.equal(
    text(tile.querySelector(".ai-stat__delta")),
    "No result recorded yet",
  );
  // With no run, the error count is missing: a dash, never an all-clear.
  const errors = tileByLabel(view.container, "Errors");
  assert.equal(errors.querySelector('[data-state="all-clear"]'), null);
  assert.match(text(errors), /—/);
  await view.cleanup();
});

// --- Item 18 ---------------------------------------------------------------

void test("zero errors read as an explicit all-clear", async () => {
  const view = await render(<SystemHealthSection health={makeHealth()} />);
  const errors = tileByLabel(view.container, "Errors");
  const clear = errors.querySelector('[data-state="all-clear"]');
  assert.ok(clear, "all-clear marker is rendered");
  assert.equal(text(clear), "None");
  assert.ok(clear.querySelector("svg"), "a check glyph accompanies it");
  // A real zero that is not a fault count keeps its number.
  assert.equal(valueOf(tileByLabel(view.container, "Docs skipped")), "0");
  await view.cleanup();
});

void test("lifecycle fault counts at zero are all-clear, soft deletes stay numeric", async () => {
  const view = await render(
    <LifecycleSummarySection
      summary={{
        recentMissingCount: 0,
        softDeletedCount: 0,
        recentAuthErrorCount: 2,
        recentWindowLabel: "7d",
      }}
      recentWindowLabel="7d"
    />,
  );
  const missing = tileByLabel(view.container, "Missing docs (7d)");
  assert.equal(text(missing.querySelector('[data-state="all-clear"]')), "None");
  const auth = tileByLabel(view.container, "Auth errors (7d)");
  assert.equal(valueOf(auth), "2");
  assert.match(text(auth), /Check source permissions/);
  assert.equal(valueOf(tileByLabel(view.container, "Soft deleted")), "0");
  await view.cleanup();
});

// --- Item 21 ---------------------------------------------------------------

function ResetHarness({
  initialSections,
  onReset,
}: {
  initialSections: string[];
  onReset: () => void;
}) {
  const [sections, setSections] = useState(initialSections);
  return (
    <ResetChangesControl
      changedSections={sections}
      disabled={false}
      onReset={() => {
        onReset();
        setSections([]);
      }}
    />
  );
}

function button(container: Element, label: string) {
  return [...container.querySelectorAll("button")].find(
    (b) => text(b) === label,
  );
}

void test("Reset asks before discarding and names the sections lost", async () => {
  let resets = 0;
  const view = await render(
    <ResetHarness
      initialSections={["Session presets", "Telemetry"]}
      onReset={() => {
        resets += 1;
      }}
    />,
  );
  await act(async () => button(view.container, "Reset")?.click());
  assert.equal(resets, 0, "the first press only asks");
  const prompt = view.container.querySelector('[aria-label="Confirm reset"]');
  assert.ok(prompt);
  assert.equal(
    text(prompt.querySelector("p")),
    "Discard unsaved changes to Session presets and Telemetry? This can't be undone.",
  );
  assert.equal(
    dom.window.document.activeElement,
    button(view.container, "Keep editing"),
    "focus lands on the safe choice",
  );

  await act(async () => button(view.container, "Keep editing")?.click());
  assert.equal(resets, 0, "keep editing discards nothing");
  assert.equal(
    view.container.querySelector('[aria-label="Confirm reset"]'),
    null,
  );
  assert.equal(
    dom.window.document.activeElement,
    button(view.container, "Reset"),
  );

  await act(async () => button(view.container, "Reset")?.click());
  await act(async () => button(view.container, "Discard changes")?.click());
  assert.equal(resets, 1, "confirming discards");
  await view.cleanup();
});

void test("Escape closes the Reset prompt without discarding", async () => {
  let resets = 0;
  const view = await render(
    <ResetHarness
      initialSections={["Caching"]}
      onReset={() => {
        resets += 1;
      }}
    />,
  );
  await act(async () => button(view.container, "Reset")?.click());
  await act(async () => {
    dom.window.document.dispatchEvent(
      new (dom.window as unknown as typeof globalThis).KeyboardEvent(
        "keydown",
        { key: "Escape" },
      ),
    );
  });
  assert.equal(
    view.container.querySelector('[aria-label="Confirm reset"]'),
    null,
  );
  assert.equal(resets, 0);
  await view.cleanup();
});

void test("Reset skips the prompt when no value actually differs", async () => {
  let resets = 0;
  const view = await render(
    <ResetHarness
      initialSections={[]}
      onReset={() => {
        resets += 1;
      }}
    />,
  );
  await act(async () => button(view.container, "Reset")?.click());
  assert.equal(resets, 1);
  assert.equal(
    view.container.querySelector('[aria-label="Confirm reset"]'),
    null,
  );
  await view.cleanup();
});
