import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

import type { AdminChatConfig } from "@/types/chat-config";
import { describeDiscardedSections } from "@/components/admin/chat-config/ResetChangesControl";
import { listChangedConfigSections } from "@/lib/admin/chat-config-changes";
import {
  formatFaultCount,
  formatKpiValue,
} from "@/lib/admin/ingestion-formatters";
import {
  describeReadError,
  summarizeReadFailures,
  toReadFailure,
} from "@/lib/admin/read-failures";
import {
  assessRunFreshness,
  formatAge,
  formatExpectedInterval,
  INGESTION_EXPECTED_INTERVAL_MS,
} from "@/lib/admin/run-freshness";
import { adminCatalog } from "@/lib/ui-copy/admin";

const en = adminCatalog.en;
const HOUR = 60 * 60 * 1000;
const NOW = Date.parse("2026-12-03T12:00:00Z");

// --- Item 16: failed reads -------------------------------------------------

void test("describeReadError keeps the code and message for the details line", () => {
  assert.equal(
    describeReadError(
      { code: "42P01", message: "relation does not exist" },
      en,
    ),
    "42P01: relation does not exist",
  );
  assert.equal(describeReadError({ message: "timeout" }, en), "timeout");
  assert.equal(describeReadError(null, en), "Unknown error");
});

void test("no failures is ok", () => {
  assert.deepEqual(summarizeReadFailures([], 4, "ingestion data", en), {
    kind: "ok",
  });
});

void test("some failed reads are a partial state that names what did not load", () => {
  const summary = summarizeReadFailures(
    [
      toReadFailure("Run history", { message: "timeout" }, en),
      toReadFailure("Lifecycle counts", { code: "500", message: "boom" }, en),
    ],
    4,
    "ingestion data",
    en,
  );
  assert.equal(summary.kind, "partial");
  assert.equal(summary.title, "Some ingestion data couldn't be loaded");
  assert.match(summary.hint, /Not loaded: Run history and Lifecycle counts\./);
  assert.deepEqual(summary.details, [
    "Run history: timeout",
    "Lifecycle counts: 500: boom",
  ]);
});

void test("every read failing is an error state, not a partial one", () => {
  const failures = ["A", "B"].map((source) =>
    toReadFailure(source, { message: "down" }, en),
  );
  const summary = summarizeReadFailures(failures, 2, "ingestion data", en);
  assert.equal(summary.kind, "error");
  assert.equal(summary.title, "Couldn't load ingestion data");
});

// --- Item 17: stale and unknown -------------------------------------------

void test("a result inside the expected interval is fresh", () => {
  const freshness = assessRunFreshness({
    lastResultAt: new Date(NOW - 5 * HOUR).toISOString(),
    nowMs: NOW,
  });
  assert.equal(freshness.state, "fresh");
  assert.equal(freshness.ageMs, 5 * HOUR);
});

void test("a result older than the interval plus grace is stale", () => {
  assert.equal(
    assessRunFreshness({
      lastResultAt: new Date(NOW - 25 * HOUR).toISOString(),
      nowMs: NOW,
    }).state,
    "fresh",
    "the one-hour grace covers run duration and cron jitter",
  );
  const stale = assessRunFreshness({
    lastResultAt: new Date(NOW - 26 * HOUR).toISOString(),
    nowMs: NOW,
  });
  assert.equal(stale.state, "stale");
  assert.equal(formatAge(stale.ageMs ?? 0, en), "26h");
});

void test("no result, or an unparseable one, is unknown", () => {
  for (const lastResultAt of [null, undefined, "", "not a date"]) {
    const freshness = assessRunFreshness({ lastResultAt, nowMs: NOW });
    assert.equal(freshness.state, "unknown");
    assert.equal(freshness.ageMs, null);
  }
});

void test("formatAge and formatExpectedInterval stay compact", () => {
  assert.equal(formatAge(30 * 1000, en), "1m");
  assert.equal(formatAge(45 * 60 * 1000, en), "45m");
  assert.equal(formatAge(3 * 24 * HOUR, en), "3d");
  assert.equal(
    formatExpectedInterval(INGESTION_EXPECTED_INTERVAL_MS, en),
    "daily",
  );
  assert.equal(formatExpectedInterval(6 * HOUR, en), "every 6h");
});

void test("the expected interval matches the daily ingest cron", () => {
  const vercel = JSON.parse(
    readFileSync(join(process.cwd(), "vercel.json"), "utf8"),
  ) as { crons: Array<{ path: string; schedule: string }> };
  const ingest = vercel.crons.find((cron) => cron.path.endsWith("/rag/ingest"));
  assert.ok(ingest, "vercel.json declares the ingest cron");
  const [minute, hour, dayOfMonth, month, dayOfWeek] =
    ingest.schedule.split(" ");
  assert.ok(/^\d+$/.test(minute) && /^\d+$/.test(hour));
  assert.deepEqual([dayOfMonth, month, dayOfWeek], ["*", "*", "*"]);
  assert.equal(INGESTION_EXPECTED_INTERVAL_MS, 24 * HOUR);
});

// --- Item 18: all-clear vs missing ----------------------------------------

void test("zero faults read as an all-clear, missing data stays a dash", () => {
  assert.deepEqual(formatFaultCount(0, en), {
    state: "all-clear",
    text: "None",
  });
  assert.deepEqual(formatFaultCount(null, en), { state: "missing", text: "—" });
  assert.deepEqual(formatFaultCount(undefined, en), {
    state: "missing",
    text: "—",
  });
  assert.deepEqual(formatFaultCount(1234, en), {
    state: "fault",
    text: "1,234",
  });
});

void test("formatKpiValue keeps a real zero instead of turning it into a dash", () => {
  assert.equal(formatKpiValue(0), "0");
  assert.equal(formatKpiValue(null), "—");
  assert.equal(formatKpiValue(undefined), "—");
  assert.equal(formatKpiValue(12_000), "12,000");
});

// --- Item 21: what Reset would discard ------------------------------------

function makeConfig(): AdminChatConfig {
  return {
    baseSystemPrompt: "You are helpful.",
    numericLimits: {
      ragTopK: { min: 1, max: 10, default: 5 },
      similarityThreshold: { min: 0, max: 1, default: 0.3 },
      contextBudget: { min: 1, max: 9000, default: 4000 },
      historyBudget: { min: 1, max: 9000, default: 2000 },
      clipTokens: { min: 1, max: 900, default: 200 },
    },
    guardrails: {
      chitchatKeywords: ["hi"],
      fallbackChitchat: "Hello",
      fallbackCommand: "No",
    },
    telemetry: { sampleRate: 1, detailLevel: "standard" },
  } as unknown as AdminChatConfig;
}

void test("listChangedConfigSections names changed sections in page order", () => {
  const saved = makeConfig();
  const current = makeConfig();
  current.telemetry = { ...current.telemetry, sampleRate: 0.5 };
  current.baseSystemPrompt = "Be brief.";
  current.guardrails = { ...current.guardrails, chitchatKeywords: [] };
  assert.deepEqual(listChangedConfigSections(saved, current, en), [
    "Core behavior & base prompt",
    "Guardrail keywords & fallbacks",
    "Telemetry",
  ]);
});

void test("an edit that was undone discards nothing", () => {
  const saved = makeConfig();
  const current = {
    ...makeConfig(),
    numericLimits: { ...makeConfig().numericLimits },
  };
  assert.notEqual(saved, current);
  assert.deepEqual(listChangedConfigSections(saved, current, en), []);
});

void test("key order alone is not a change", () => {
  const saved = makeConfig();
  const current = makeConfig();
  current.guardrails = {
    fallbackCommand: "No",
    fallbackChitchat: "Hello",
    chitchatKeywords: ["hi"],
  };
  assert.deepEqual(listChangedConfigSections(saved, current, en), []);
});

void test("describeDiscardedSections joins names as a sentence", () => {
  assert.equal(describeDiscardedSections(["Telemetry"], en), "Telemetry");
  assert.equal(
    describeDiscardedSections(["Caching", "Telemetry"], en),
    "Caching and Telemetry",
  );
  assert.equal(describeDiscardedSections(["A", "B", "C"], en), "A, B and C");
});
