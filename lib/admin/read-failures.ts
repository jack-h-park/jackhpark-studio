/**
 * Admin pages read several tables per request. A failed read must surface as
 * a failure, never as an empty list or a zero (guidelines § 5, view states).
 * This module turns Supabase read results into a serializable failure list
 * and a page-level summary: ok, partial (some reads failed) or error (all
 * reads failed).
 */

import type { AdminCopy } from "@/lib/ui-copy/admin";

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

export function describeReadError(
  error: ReadErrorLike,
  adminCopy: AdminCopy,
): string {
  const copy = adminCopy.states;
  if (!error) {
    return copy.unknownError;
  }
  const message = error.message?.trim() || copy.unknownError;
  const code = error.code?.trim();
  return code ? `${code}: ${message}` : message;
}

export function toReadFailure(
  source: string,
  error: ReadErrorLike,
  adminCopy: AdminCopy,
): AdminReadFailure {
  return { source, detail: describeReadError(error, adminCopy) };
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
  adminCopy: AdminCopy,
): ReadFailureSummary {
  const copy = adminCopy.states;
  if (failures.length === 0) {
    return { kind: "ok" };
  }

  const details = failures.map(
    (failure) => `${failure.source}: ${failure.detail}`,
  );

  if (failures.length >= totalReads) {
    return {
      kind: "error",
      title: copy.readFailure.errorTitle(subject),
      hint: copy.readFailure.errorHint,
      details,
    };
  }

  const names = failures.map((failure) => failure.source);
  return {
    kind: "partial",
    title: copy.readFailure.partialTitle(subject),
    hint: copy.readFailure.partialHint(copy.readFailure.sourceList(names)),
    details,
  };
}
