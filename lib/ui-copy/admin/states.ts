import { defineCopy } from "./define";

/** View states shared by every Admin page (guidelines § 5). */
export const statesCopy = defineCopy({
  retry: "Retry",
  technicalDetails: "Technical details",
  unknownError: "Unknown error",
  readFailure: {
    errorTitle: (subject: string) => `Couldn't load ${subject}`,
    errorHint:
      "None of the reads answered, so nothing below reflects the current state. Retry, or check the Supabase connection.",
    partialTitle: (subject: string) => `Some ${subject} couldn't be loaded`,
    partialHint: (sources: string) =>
      `Not loaded: ${sources}. Everything else on this page is current.`,
    /** Joins source names: "a", "a and b", "a, b and c". */
    sourceList: (items: readonly string[]) =>
      items.length <= 2
        ? items.join(" and ")
        : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`,
  },
});
