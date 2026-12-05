import { ingestionOverviewCopy } from "./ingestion-overview";
import { ingestionRunsCopy } from "./ingestion-runs";

/**
 * /admin/ingestion. Two files so the read-only overview and the run workflow
 * stay reviewable apart; their surface keys never overlap.
 */
export const ingestionCopy = {
  ...ingestionOverviewCopy,
  ...ingestionRunsCopy,
} as const;
