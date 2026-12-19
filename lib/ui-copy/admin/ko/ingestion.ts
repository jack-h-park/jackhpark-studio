import type { Messages } from "../define";
import type { ingestionCopy } from "../ingestion";
import { ingestionOverviewCopyKo } from "./ingestion-overview";
import { ingestionRunsCopyKo } from "./ingestion-runs";

/** /admin/ingestion in Korean, assembled like the English area. */
export const ingestionCopyKo: Messages<typeof ingestionCopy> = {
  ...ingestionOverviewCopyKo,
  ...ingestionRunsCopyKo,
};
