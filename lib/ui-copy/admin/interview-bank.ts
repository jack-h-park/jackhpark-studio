import { defineCopy } from "./define";

const confidentialNameHint =
  "Describe the product without its name, or mark it public in the wiki's confidential-names list once it is announced.";

/** /admin/interview-bank: the interview Q&A bank preview. */
export const interviewBankCopy = defineCopy({
  page: "Interview bank",
  subtitle:
    "What would the next ingest publish to JackGPT from the interview Q&A bank, and what would it hold back?",
  /**
   * Why a question is held back, phrased as what to do about it rather than as
   * an error code. Keyed by the adapter's reason slug.
   */
  reasons: {
    statusNotPublishable: {
      label: "No supported draft",
      hint: "Develop it to drafted before it can be published.",
    },
    notOptedIn: {
      label: "Not opted in",
      hint: "Add publish_to_jackgpt: true to publish it.",
    },
    noQuestion: {
      label: "No question in frontmatter",
      hint: "Add a question: field.",
    },
    noAnswerSections: {
      label: "No answer sections",
      hint: "Add a ## Short Version or ## Answer Draft.",
    },
    confidentialName: {
      label: "Names an unannounced product",
      hint: confidentialNameHint,
    },
  },
  /** Shown when the bank or the confidential-names list cannot be read. */
  readError: {
    title: "Could not read the bank",
    intro: "The usual cause is a missing or expired",
    tokenEnv: "INTERVIEW_BANK_GITHUB_TOKEN",
    middle: ", or the wiki's",
    namesFile: "confidential-names.yaml",
    outro:
      "missing or malformed — nothing is published unchecked, so either one stops the ingest.",
  },
  withheld: {
    title: (count: number) =>
      `${count} question(s) withheld: the published text names an unannounced product`,
    body: (slugs: string) =>
      `${slugs}. The ingest refuses these and withdraws any copy an earlier run published. ${confidentialNameHint}`,
  },
  stats: {
    questions: "Questions",
    published: "Published to JackGPT",
    heldBack: "Held back",
  },
  /**
   * The publication-gate card's description, split around its inline <code>
   * and <strong> markup; the parts render in this order.
   */
  gate: {
    title: "Publication gate",
    intro: "A question is published only when its status is",
    statusDrafted: "drafted",
    statusReviewed: "reviewed",
    statusOr: ", or",
    statusDeliveryReady: "delivery_ready",
    and: "and",
    optInIntro: "its frontmatter carries",
    optInToken: "publish_to_jackgpt: true",
    embeddedIntro: ". Only",
    shortVersion: "## Short Version",
    embeddedAnd: "and",
    answerDraft: "## Answer Draft",
    privateIntro: "are embedded —",
    evidenceNotes: "## Evidence Notes",
    gaps: "## Gaps",
    improvementNotes: "## Improvement Notes",
    outro:
      "and anything added later stay private. The embedded text must also carry no name from the wiki's list of unannounced products.",
    heldBackItem: (count: number, reason: string) => `${count} ${reason}`,
    heldBack: (items: readonly string[]) => `Held back: ${items.join(", ")}.`,
  },
  table: {
    columns: {
      published: "Published",
      question: "Question",
      category: "Category",
      status: "Status",
      reviewed: "Reviewed",
      detail: "Detail",
      publishedText: "Published text",
    },
    yes: "Yes",
    no: "No",
    characters: (count: string) => `${count} chars`,
    confidentialMatches: (label: string, matches: readonly string[]) =>
      `${label}: ${matches.join(", ")}`,
    showText: "Show the published text",
    hideText: "Hide the published text",
    empty: "No questions found in the bank.",
    showMore: (count: number) => `Show ${count} more`,
  },
});
