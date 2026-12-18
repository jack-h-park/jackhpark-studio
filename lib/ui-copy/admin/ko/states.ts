import type { Messages } from "../define";
import type { statesCopy } from "../states";

/** View states shared by every Admin page (guidelines § 5). */
export const statesCopyKo: Messages<typeof statesCopy> = {
  retry: "다시 시도",
  technicalDetails: "기술 세부 정보",
  unknownError: "알 수 없는 오류",
  readFailure: {
    errorTitle: (subject: string) => `${subject} 불러오기 실패`,
    errorHint:
      "응답한 읽기 요청이 하나도 없어 아래 내용은 현재 상태를 반영하지 않습니다. 다시 시도하거나 Supabase 연결을 확인하세요.",
    partialTitle: (subject: string) => `${subject} 일부를 불러오지 못했습니다`,
    partialHint: (sources: string) =>
      `불러오지 못한 항목: ${sources}. 이 페이지의 나머지 내용은 최신 상태입니다.`,
    /** Joins source names: "a", "a, b", "a, b, c" (no particle after a name). */
    sourceList: (items: readonly string[]) => items.join(", "),
  },
};
