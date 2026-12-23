/**
 * Must equal `maxDuration` in `pages/api/admin/manual-ingest.ts`. Vercel reads
 * that value statically, so the route has to repeat it as a literal.
 */
const MANUAL_INGEST_LIMIT_SECONDS = 800;

/** Time to finish pages already in flight and write the run record. */
const HEADROOM_SECONDS = 45;

/**
 * A run killed at the function limit stays `in_progress` for ever. Stopping
 * before it records what was not reached, and the next run continues.
 */
export function withIngestionDeadline<T extends object>(
  request: T,
  startedAt: number,
): T & { deadlineAt: number } {
  return {
    ...request,
    deadlineAt:
      startedAt + (MANUAL_INGEST_LIMIT_SECONDS - HEADROOM_SECONDS) * 1000,
  };
}
