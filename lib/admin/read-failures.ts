/**
 * Admin pages read several tables per request. A failed read must surface as
 * a failure, never as an empty list or a zero (guidelines § 5, view states).
 * This module turns Supabase read results into a serializable failure list
 * and a page-level summary: ok, partial (some reads failed) or error (all
 * reads failed).
 */

export type AdminReadFailure = {
  /** Owner-facing name of what could not be read, e.g. "Run history". */
  source: string;
  /** Technical reason, shown one step away (in a details disclosure). */
  detail: string;
};

export type ReadErrorLike = {
  message?: string | null;
  code?: string | null;
} | null;

export function describeReadError(error: ReadErrorLike): string {
  if (!error) {
    return "Unknown error";
  }
  const message = error.message?.trim() || "Unknown error";
  const code = error.code?.trim();
  return code ? `${code}: ${message}` : message;
}

export function toReadFailure(
  source: string,
  error: ReadErrorLike,
): AdminReadFailure {
  return { source, detail: describeReadError(error) };
}

export type ReadFailureSummary =
  | { kind: "ok" }
  | {
      kind: "partial" | "error";
      title: string;
      hint: string;
      details: string[];
    };

export function summarizeReadFailures(
  failures: AdminReadFailure[],
  totalReads: number,
  subject: string,
): ReadFailureSummary {
  if (failures.length === 0) {
    return { kind: "ok" };
  }

  const details = failures.map(
    (failure) => `${failure.source}: ${failure.detail}`,
  );

  if (failures.length >= totalReads) {
    return {
      kind: "error",
      title: `Couldn't load ${subject}`,
      hint: "None of the reads answered, so nothing below reflects the current state. Retry, or check the Supabase connection.",
      details,
    };
  }

  const names = failures.map((failure) => failure.source);
  return {
    kind: "partial",
    title: `Some ${subject} couldn't be loaded`,
    hint: `Not loaded: ${formatList(names)}. Everything else on this page is current.`,
    details,
  };
}

function formatList(items: string[]): string {
  if (items.length <= 1) {
    return items.join("");
  }
  if (items.length === 2) {
    return `${items[0]} and ${items[1]}`;
  }
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
