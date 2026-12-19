/**
 * Freshness of the latest ingestion result (guidelines § 5): a result older
 * than its expected interval is stale (warning tone, shown with its age), and
 * a missing result is unknown (hollow, labelled), never a muted success.
 */

import type { AdminCopy } from "@/lib/ui-copy/admin";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * The ingest cron in vercel.json runs once a day ("0 7 * * *"); a test pins
 * the two together. The grace covers a run's own duration and cron jitter.
 */
export const INGESTION_EXPECTED_INTERVAL_MS = DAY_MS;
export const INGESTION_STALE_GRACE_MS = HOUR_MS;

export type RunFreshness =
  | { state: "fresh"; ageMs: number; expectedIntervalMs: number }
  | { state: "stale"; ageMs: number; expectedIntervalMs: number }
  | { state: "unknown"; ageMs: null; expectedIntervalMs: number };

export function assessRunFreshness({
  lastResultAt,
  nowMs,
  expectedIntervalMs = INGESTION_EXPECTED_INTERVAL_MS,
  graceMs = INGESTION_STALE_GRACE_MS,
}: {
  lastResultAt: string | null | undefined;
  nowMs: number;
  expectedIntervalMs?: number;
  graceMs?: number;
}): RunFreshness {
  const timestamp = lastResultAt ? Date.parse(lastResultAt) : Number.NaN;
  if (!Number.isFinite(timestamp)) {
    return { state: "unknown", ageMs: null, expectedIntervalMs };
  }
  // Clock skew can put a fresh result slightly in the future.
  const ageMs = Math.max(0, nowMs - timestamp);
  return {
    state: ageMs > expectedIntervalMs + graceMs ? "stale" : "fresh",
    ageMs,
    expectedIntervalMs,
  };
}

/** Compact age such as "45m", "26h" or "3d". */
export function formatAge(ageMs: number, adminCopy: AdminCopy): string {
  const copy = adminCopy.ingestion.freshness;
  if (ageMs < HOUR_MS) {
    return copy.ageMinutes(Math.max(1, Math.floor(ageMs / 60_000)));
  }
  if (ageMs < 2 * DAY_MS) {
    return copy.ageHours(Math.floor(ageMs / HOUR_MS));
  }
  return copy.ageDays(Math.floor(ageMs / DAY_MS));
}

export function formatExpectedInterval(
  intervalMs: number,
  adminCopy: AdminCopy,
): string {
  const copy = adminCopy.ingestion.freshness;
  if (intervalMs === DAY_MS) {
    return copy.daily;
  }
  if (intervalMs % DAY_MS === 0) {
    return copy.everyDays(intervalMs / DAY_MS);
  }
  if (intervalMs % HOUR_MS === 0) {
    return copy.everyHours(intervalMs / HOUR_MS);
  }
  return copy.everyMinutes(Math.round(intervalMs / 60_000));
}
