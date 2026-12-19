import type { Messages } from "../define";
import type { documentsCopy } from "../documents";

/** /admin/documents and a document's detail page. */
export const documentsCopyKo: Messages<typeof documentsCopy> = {
  visibility: {
    public: "공개",
    private: "비공개",
  },
  status: {
    /** Title-cased label for a document with no status (list and filters). */
    unknown: "확인 불가",
    /** A document's lifecycle status, keyed by the stored value. */
    active: "활성",
    missing: "누락",
    archived: "보관됨",
    softDeleted: "삭제됨",
  },
  list: {
    page: "문서",
    subtitle:
      "RAG 코퍼스에 어떤 문서가 있고, 어떤 문서가 동기화에 실패했거나 사라졌나요?",
    card: {
      title: "문서",
      description: "수집된 모든 문서와 관련 메타데이터를 살펴봅니다.",
    },
    loadError: {
      title: "문서를 불러오지 못했습니다",
      hint: "문서 테이블이 응답하지 않아 이 목록은 비어 있는 것이 아니라 확인할 수 없는 상태입니다. 필터는 유지됩니다. 다시 시도해 다시 읽으세요.",
      navigationHint:
        "다음 문서 페이지를 불러오지 못했습니다. 다시 시도해 다시 읽으세요.",
    },
    summary: {
      empty: "아직 표시할 문서가 없습니다.",
      range: (first: number, last: number, total: number) =>
        `전체 ${total}개 중 ${first}-${last}개 표시`,
    },
    empty: {
      title: "문서 없음",
      helper: "필터를 조정해 보세요.",
      reset: "필터 초기화",
    },
  },
  filters: {
    title: "검색 및 필터",
    description: "ID, 유형, 페르소나, 공개 여부, 소스, 상태로 문서를 찾습니다.",
    labels: {
      search: "검색",
      docType: "문서 유형",
      persona: "페르소나",
      source: "소스",
      visibility: "공개 여부",
      status: "상태",
    },
    searchPlaceholder: "제목 또는 doc_id",
    any: "전체",
    reset: "초기화",
    apply: "적용",
    activeFilters: "적용된 필터:",
    /** One active-filter token, e.g. `Persona=professional`. */
    token: (label: string, value: string) => `${label}=${value}`,
    quotedQuery: (query: string) => `"${query}"`,
    overflow: (count: number) => `+${count}개 더`,
  },
  table: {
    columns: {
      preview: "미리보기",
      title: "제목",
      source: "소스",
      identifiers: "식별자",
      status: "상태",
      lastSync: "마지막 동기화",
      lastIngested: "마지막 수집",
      chunks: "청크",
    },
    missingSince: (day: string) => `누락 시작: ${day}`,
    fetchStatus: (status: string | number) => `가져오기: ${status}`,
    includedInRetrieval: "검색에 포함됨",
    excludedFromRetrieval: "검색에서 제외됨",
    rawIdAvailable: "Raw ID 있음",
    noRawId: "Raw ID 없음",
    never: "없음",
    chunksTitle: (count: number) => `청크: ${count}개`,
    /** The pager under the table. */
    pagination: {
      previous: "이전",
      next: "다음",
      pageOf: (page: string, totalPages: string) =>
        `${page} / ${totalPages} 페이지`,
    },
  },
  idCell: {
    copyAriaLabel: {
      canonical: "정규 문서 ID 복사",
      raw: "Raw 문서 ID 복사",
    },
    copyTooltip: {
      copied: "복사됨",
      canonical: "정규 ID 복사",
      raw: "RAW ID 복사",
    },
    rawAvailable: "RAW 있음",
    rawUnavailable: "RAW 없음",
    identifier: "식별자",
    raw: "Raw",
    canonical: "정규",
    rawMissing: "(없음)",
  },
  preview: {
    noPreview: "미리보기가 없습니다.",
    iconAlt: (title: string) => `${title} 아이콘`,
  },
  detail: {
    page: "문서 세부 정보",
    subtitle:
      "이 문서가 수집되어 최신 상태인지, 메타데이터가 올바른지 확인합니다.",
    lastIngestedPrefix: "마지막 수집",
    notIngested: "아직 수집되지 않음",
    nextAction: {
      softDeleted:
        "문서가 소프트 삭제되었습니다. 검색에 다시 포함하려면 소프트 삭제를 해제하세요.",
      notionNotFound: "Notion 페이지가 이동되었거나 삭제되었는지 확인하세요.",
      notionAuth: "이 소스의 Notion 인증 및 토큰 권한을 확인하세요.",
      unreachable: "소스에 접근할 수 있는지 확인한 뒤 수집을 다시 실행하세요.",
      notEligible:
        "문서가 검색 대상이 아닙니다. 상태와 수집 내역을 검토하세요.",
      none: "필요한 조치가 없습니다.",
    },
    toast: {
      saveFailed: "메타데이터를 업데이트하지 못했습니다.",
      saved: "메타데이터를 저장했습니다.",
      savedWithoutDocument:
        "메타데이터를 업데이트했지만 반환된 문서가 없습니다.",
      unexpectedError: "예기치 않은 오류가 발생했습니다.",
      rawCopied: "Raw 메타데이터를 복사했습니다.",
      dismissAriaLabel: "알림 닫기",
    },
    confirmLeave:
      "저장하지 않은 메타데이터 변경 사항이 있습니다. 변경 사항을 버리고 돌아갈까요?",
    confirmDiscard: "저장하지 않은 변경 사항을 버릴까요?",
    tagWarnings: {
      emptyTrimmed: "빈 태그를 제거했습니다.",
      duplicatesMerged: "중복 태그를 합쳤습니다.",
    },
    documentCard: {
      title: "문서",
      openSourceAriaLabel: "소스 열기",
      unsavedChanges: "저장하지 않은 변경 사항",
      backToList: "목록으로",
      saveMetadata: "메타데이터 저장",
      sourcePill: (source: string) => `소스: ${source}`,
      statusPill: (status: string) => `상태: ${status}`,
      unset: "미설정",
    },
    form: {
      sourceType: "소스 유형",
      docType: "문서 유형",
      docTypeHelp: "문서 유형은 이 소스를 어떻게 노출할지 알려 줍니다.",
      personaType: "페르소나 유형",
      personaTypeHelp: "페르소나 유형은 이 문서의 어조를 맞추는 데 쓰입니다.",
      public: "공개",
      publicHelp: "이 문서를 검색과 채팅 응답에 노출할지 결정합니다.",
      tags: "태그 (쉼표로 구분)",
      tagsPlaceholder: "tag-one, tag-two",
      tagsHelp:
        "태그는 메타데이터를 구조화합니다. 중복과 공백은 자동으로 정리됩니다.",
    },
    identifiers: {
      title: "식별자",
      description: "이 문서에 저장된 Raw ID와 정규 ID입니다.",
    },
    retrieval: {
      title: "검색 상태",
      description: "검색 대상 여부와 진단 정보입니다.",
      eligible: (eligible: boolean) =>
        `검색 대상: ${eligible ? "예" : "아니요"}`,
      fetchStatus: (status: string | number) => `가져오기 상태: ${status}`,
      reason: (reason: string) => `사유: ${reason}`,
      reasons: {
        included: "검색에 포함됩니다.",
        excludedInactive: "제외됨 (상태가 active여야 함)",
        excludedSoftDeleted: "제외됨 (소프트 삭제됨)",
      },
      lastError: (error: string) => `마지막 오류: ${error}`,
      suggestedNextAction: (action: string) => `권장 조치: ${action}`,
    },
    lifecycle: {
      title: "수명 주기 타임라인",
      description: "최근 수명 주기 이벤트와 동기화 메타데이터입니다.",
      lastSyncAttempt: "마지막 동기화 시도",
      lastSyncSuccess: "마지막 동기화 성공",
      missingDetectedAt: "누락 감지 시각",
      softDeletedAt: "소프트 삭제 시각",
      lastFetchStatus: "마지막 가져오기 상태",
      lastFetchError: "마지막 가져오기 오류",
      never: "없음",
    },
    stats: {
      title: "통계",
      description: "이 문서의 수집 스냅샷입니다.",
      chunks: "청크",
      characters: "문자 수",
      lastIngested: "마지막 수집",
      lastSourceUpdate: "마지막 소스 업데이트",
      noChunks: "아직 수집된 청크가 없습니다.",
      shortDocument: (characters: string) => `짧은 문서 (${characters})`,
      outOfSync: "동기화 안 됨",
    },
    rawMetadata: {
      title: "Raw 메타데이터 (디버그)",
      description: "저장된 JSON의 디버그 보기입니다.",
      show: "Raw 메타데이터 보기",
      copyJson: "JSON 복사",
      disableWrap: "줄 바꿈 끄기",
      wrapLines: "줄 바꿈",
    },
    /** The floating banner shown while the metadata form has unsaved edits. */
    saveBanner: {
      message: "저장하지 않은 변경 사항이 있습니다",
      discard: "버리기",
      save: "변경 사항 저장",
    },
  },
};
