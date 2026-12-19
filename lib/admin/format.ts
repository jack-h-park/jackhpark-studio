// The one formatter set for Admin (shared guidelines § 7, D11, D12). Names
// follow the kit's format.ts (EMPTY_VALUE, parseTimestamp) so the two converge.

import type { AdminCopy } from "@/lib/ui-copy/admin";

export const ADMIN_LOCALE = "en-US";

/** The empty-value mark. `--` is never used. */
export const EMPTY_VALUE = "—";

const integerFormatter = new Intl.NumberFormat(ADMIN_LOCALE);
const compactFormatter = new Intl.NumberFormat(ADMIN_LOCALE, {
  notation: "compact",
  maximumFractionDigits: 1,
});

const DATE_TIME_PREFIX = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/;
const UTC_OFFSET_SUFFIX = /(?:Z|[+-]\d\d:?\d\d|[+-]\d\d)$/i;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

type TimestampInput = string | number | Date | null | undefined;

/** Parse ISO and Postgres timestamps, treating zone-less server times as UTC. */
export function parseTimestamp(value: string): Date {
  const trimmed = value.trim();
  const zoneless =
    DATE_TIME_PREFIX.test(trimmed) && !UTC_OFFSET_SUFFIX.test(trimmed);
  return new Date(zoneless ? `${trimmed.replace(" ", "T")}Z` : trimmed);
}

function toDate(value: TimestampInput): Date | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const date =
    value instanceof Date
      ? value
      : typeof value === "number"
        ? new Date(value)
        : parseTimestamp(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * `YYYY-MM-DD HH:mm` in the viewer's local time. Built from date parts rather
 * than a locale pattern, so no machine locale can reorder it.
 */
export function formatTimestamp(value: TimestampInput): string {
  const date = toDate(value);
  if (!date) {
    return EMPTY_VALUE;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * `YYYY-MM-DD`. A date with no time is formatted in UTC so it never shifts by
 * a day; a full timestamp is shown in the viewer's local time.
 */
export function formatDay(value: TimestampInput): string {
  if (typeof value === "string" && DATE_ONLY.test(value.trim())) {
    return value.trim();
  }
  const date = toDate(value);
  if (!date) {
    return EMPTY_VALUE;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
}

/** `HH:mm:ss`, 24-hour, for log lines inside one run. */
export function formatClockTime(value: TimestampInput): string {
  const date = toDate(value);
  if (!date) {
    return EMPTY_VALUE;
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;
}

export function formatCount(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return EMPTY_VALUE;
  }
  return integerFormatter.format(value);
}

/** Wall time of a run. Zero is a real duration; missing or negative is not. */
export function formatDuration(
  durationMs: number | null | undefined,
  copy: AdminCopy,
): string {
  if (
    durationMs === null ||
    durationMs === undefined ||
    !Number.isFinite(durationMs) ||
    durationMs < 0
  ) {
    return EMPTY_VALUE;
  }
  const seconds = Math.floor(durationMs / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes === 0) {
    return copy.ingestion.formats.durationSeconds(seconds);
  }
  return copy.ingestion.formats.durationMinutes(minutes, seconds % 60);
}

/**
 * Corpus size. It is counted in characters, not bytes, so it is labelled in
 * characters: `950 chars`, `12.3K chars`, `1.2M chars`.
 */
export function formatCharacterSize(
  characters: number | null | undefined,
  copy: AdminCopy,
): string {
  if (
    characters === null ||
    characters === undefined ||
    !Number.isFinite(characters) ||
    characters <= 0
  ) {
    return EMPTY_VALUE;
  }
  return copy.ingestion.formats.characters(compactFormatter.format(characters));
}

/** The exact character count, for the detail line under a compact size. */
export function formatCharacterCount(
  characters: number | null | undefined,
  copy: AdminCopy,
): string {
  if (
    characters === null ||
    characters === undefined ||
    !Number.isFinite(characters)
  ) {
    return EMPTY_VALUE;
  }
  return copy.ingestion.formats.characters(integerFormatter.format(characters));
}
