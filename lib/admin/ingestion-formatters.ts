import type { StatusPillVariant } from "@/components/ui/status-pill";
import { adminCopy } from "@/lib/ui-copy/admin";

import type { RunStatus } from "./ingestion-runs";
import type { SnapshotSummary } from "./ingestion-types";
import type { SnapshotRecord } from "./rag-snapshot";
import { ADMIN_LOCALE, EMPTY_VALUE } from "./format";

export const numberFormatter = new Intl.NumberFormat(ADMIN_LOCALE);

export function formatDeltaLabel(delta: number | null): string | null {
  if (delta === null || delta === 0) {
    return null;
  }
  const formatted = numberFormatter.format(Math.abs(delta));
  return delta > 0 ? `+${formatted}` : `-${formatted}`;
}

export function formatPercentChange(
  current: number,
  previous: number,
): string | null {
  if (previous === 0) {
    return null;
  }
  const change = ((current - previous) / previous) * 100;
  if (!Number.isFinite(change) || change === 0) {
    return null;
  }
  const rounded = change.toFixed(1);
  const prefix = change > 0 ? "+" : "";
  return `${prefix}${rounded}%`;
}

export function buildSparklineData(
  values: number[],
): { path: string; min: number; max: number } | null {
  if (!values || values.length < 2) {
    return null;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const path = values
    .map((value, index) => {
      const normalized = (value - min) / range;
      const x = (index / (values.length - 1)) * 100;
      const y = 100 - normalized * 100;
      return `${index === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ");
  return { path, min, max };
}

/**
 * `—` is reserved for data that is truly missing (null/undefined). A zero is
 * a real observation and renders as "0"; counts of faults use
 * `formatFaultCount` so zero reads as an explicit all-clear.
 */
export function formatKpiValue(
  value: number | null | undefined,
  format: (value: number) => string = (val) => numberFormatter.format(val),
): string {
  if (value === null || value === undefined) {
    return MISSING_VALUE;
  }
  return format(value);
}

export const MISSING_VALUE = EMPTY_VALUE;
export const ALL_CLEAR_LABEL = adminCopy.ingestion.faultCount.allClear;

export type FaultCountDisplay =
  | { state: "missing"; text: typeof MISSING_VALUE }
  | { state: "all-clear"; text: typeof ALL_CLEAR_LABEL }
  | { state: "fault"; text: string };

/** Errors, auth failures and the like: zero is an all-clear, not a blank. */
export function formatFaultCount(
  value: number | null | undefined,
): FaultCountDisplay {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return { state: "missing", text: MISSING_VALUE };
  }
  if (value <= 0) {
    return { state: "all-clear", text: ALL_CLEAR_LABEL };
  }
  return { state: "fault", text: numberFormatter.format(value) };
}

export function toSnapshotSummary(snapshot: SnapshotRecord): SnapshotSummary {
  return {
    id: snapshot.id,
    capturedAt: snapshot.capturedAt,
    embeddingSpaceId: snapshot.embeddingSpaceId,
    embeddingProvider: snapshot.embeddingProvider,
    embeddingLabel: snapshot.embeddingLabel,
    runId: snapshot.runId,
    runStatus: snapshot.runStatus,
    ingestionMode: snapshot.ingestionMode,
    schemaVersion: snapshot.schemaVersion,
    totalDocuments: snapshot.totalDocuments,
    totalChunks: snapshot.totalChunks,
    totalCharacters: snapshot.totalCharacters,
    deltaDocuments: snapshot.deltaDocuments,
    deltaChunks: snapshot.deltaChunks,
    deltaCharacters: snapshot.deltaCharacters,
  };
}

export const runStatusVariantMap: Record<
  RunStatus | "unknown" | "skipped",
  StatusPillVariant
> = {
  success: "success",
  completed_with_errors: "warning",
  failed: "error",
  in_progress: "info",
  skipped: "muted",
  unknown: "muted",
};

export const SNAPSHOT_HISTORY_LIMIT = 8;

export function formatIngestionModeLabel(
  mode: string | null | undefined,
): string {
  const labels = adminCopy.ingestion.formats.ingestionMode;
  switch (mode) {
    case "full":
      return labels.full;
    case "partial":
      return labels.partial;
    case "incremental":
      return labels.incremental;
    default:
      return mode ?? EMPTY_VALUE;
  }
}
