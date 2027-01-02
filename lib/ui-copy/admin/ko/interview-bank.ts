import type { Messages } from "../define";
import type { interviewBankCopy } from "../interview-bank";

const confidentialNameHint =
  "제품 이름 없이 설명하거나, 제품이 발표된 뒤 wiki의 비공개 이름 목록에서 공개로 표시하세요.";

/** /admin/interview-bank: the interview Q&A bank preview. */
export const interviewBankCopyKo: Messages<typeof interviewBankCopy> = {
  page: "인터뷰 뱅크",
  subtitle:
    "다음 수집에서 인터뷰 Q&A 뱅크의 어떤 내용이 JackGPT에 게시되고, 어떤 내용이 보류될까요?",
  /**
   * Why a question is held back, phrased as what to do about it rather than as
   * an error code. Keyed by the adapter's reason slug.
   */
  reasons: {
    statusNotPublishable: {
      label: "지원되는 초안 없음",
      hint: "게시하려면 drafted 단계까지 작성하세요.",
    },
    notOptedIn: {
      label: "게시 미선택",
      hint: "게시하려면 publish_to_jackgpt: true를 추가하세요.",
    },
    noQuestion: {
      label: "frontmatter에 질문 없음",
      hint: "question: 필드를 추가하세요.",
    },
    noAnswerSections: {
      label: "답변 섹션 없음",
      hint: "## Short Version 또는 ## Answer Draft를 추가하세요.",
    },
    confidentialName: {
      label: "미발표 제품 이름 포함",
      hint: confidentialNameHint,
    },
  },
  /** Shown when the bank or the confidential-names list cannot be read. */
  readError: {
    title: "뱅크를 읽지 못했습니다",
    intro: "주된 원인은 없거나 만료된",
    tokenEnv: "INTERVIEW_BANK_GITHUB_TOKEN",
    middle: ", 또는 없거나 형식이 잘못된 wiki의",
    namesFile: "confidential-names.yaml",
    outro:
      "파일입니다. 검사 없이 게시되는 내용은 없으므로 둘 중 하나만 문제여도 수집이 중단됩니다.",
  },
  withheld: {
    title: (count: number) =>
      `질문 ${count}개 보류: 게시될 텍스트에 미발표 제품 이름이 있습니다`,
    body: (slugs: string) =>
      `${slugs}. 수집 시 이 질문들은 거부되며, 이전 실행에서 게시된 사본도 회수됩니다. ${confidentialNameHint}`,
  },
  stats: {
    questions: "질문",
    published: "JackGPT에 게시됨",
    heldBack: "보류됨",
  },
  /**
   * The publication-gate card's description, split around its inline <code>
   * and <strong> markup; the parts render in this order.
   */
  gate: {
    title: "게시 조건",
    intro: "질문은 상태가 다음 중 하나여야 게시됩니다:",
    statusDrafted: "drafted",
    statusReviewed: "reviewed",
    statusOr: ", 또는",
    statusDeliveryReady: "delivery_ready",
    and: "그리고",
    optInIntro: "frontmatter에 다음 값도 있어야 합니다:",
    optInToken: "publish_to_jackgpt: true",
    embeddedIntro: ". 임베딩 대상은",
    shortVersion: "## Short Version",
    embeddedAnd: "및",
    answerDraft: "## Answer Draft",
    privateIntro: "섹션뿐이며,",
    evidenceNotes: "## Evidence Notes",
    gaps: "## Gaps",
    improvementNotes: "## Improvement Notes",
    outro:
      "및 이후 추가되는 섹션은 비공개로 유지됩니다. 임베딩되는 텍스트에는 wiki의 미발표 제품 목록에 있는 이름이 하나도 없어야 합니다.",
    heldBackItem: (count: number, reason: string) => `${reason} ${count}건`,
    heldBack: (items: readonly string[]) => `보류: ${items.join(", ")}.`,
  },
  table: {
    columns: {
      published: "게시",
      question: "질문",
      category: "카테고리",
      status: "상태",
      reviewed: "검토",
      detail: "세부 정보",
      publishedText: "게시 텍스트",
    },
    yes: "예",
    no: "아니요",
    characters: (count: string) => `${count}자`,
    confidentialMatches: (label: string, matches: readonly string[]) =>
      `${label}: ${matches.join(", ")}`,
    showText: "게시 텍스트 보기",
    hideText: "게시 텍스트 숨기기",
    empty: "뱅크에 질문이 없습니다.",
    showMore: (count: number) => `${count}개 더 보기`,
  },
};
