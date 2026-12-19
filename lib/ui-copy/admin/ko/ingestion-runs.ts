import type { Messages } from "../define";
import type { ingestionRunsCopy } from "../ingestion-runs";

/** /admin/ingestion, the run half: manual ingestion workflow, its log and summary, and recent runs. */
export const ingestionRunsCopyKo: Messages<typeof ingestionRunsCopy> = {
  manualIngestion: {
    title: "수동 수집",
    description:
      "Notion 페이지나 외부 URL의 수집을 직접 실행하고 여기에서 진행 상황을 확인합니다.",
    runId: (runId: string) => `실행 ID: ${runId}`,
    /** The pill beside the description, for the run started from this panel. */
    status: {
      idle: "대기 중",
      inProgress: "진행 중",
      success: "성공",
      completedWithErrors: "오류와 함께 완료",
      failed: "실패",
    },
    completedNotice:
      "수집 실행이 완료되었습니다. 최신 데이터를 보려면 대시보드를 새로고침하세요.",
    refreshDashboard: "대시보드 새로고침",
    /** Shown under the sync strategy step, set by the form's own checks or a failed request. */
    errors: {
      notionPageRequired: "Notion 페이지 ID 또는 URL을 하나 이상 입력하세요.",
      urlRequired: "수집할 URL을 하나 이상 입력하세요.",
      urlInvalid: "올바른 URL을 입력하세요.",
      urlProtocol: "HTTP 및 HTTPS URL만 지원합니다.",
      requestFailed: (status: number) => `요청에 실패했습니다. (${status})`,
      serverInitFailed: (status: number) =>
        `서버 오류 (${status}): API 경로를 초기화하지 못했습니다. 자세한 내용은 서버 로그를 확인하세요.`,
      streamingUnsupported: "이 브라우저는 스트리밍 응답을 지원하지 않습니다.",
      endedUnexpectedly: "수동 수집이 예기치 않게 종료되었습니다.",
      runFailed: "수동 수집을 실행하는 중 오류가 발생했습니다.",
    },
  },
  workflow: {
    source: {
      title: "소스",
      notionHint: "워크스페이스에서 동기화합니다.",
      urlHint: "공개 글을 가져옵니다.",
    },
    scope: {
      title: "수집 범위",
      notionHint: "수집할 페이지",
      urlHint: "수집할 URL",
      workspace: {
        label: "이 워크스페이스의 모든 페이지 수집",
        description:
          "워크스페이스 전체의 모든 페이지를 다시 스캔해 수집합니다.",
      },
      selected: {
        label: "선택한 페이지만 수집",
        description:
          "선택한 페이지만 수집합니다. 필요하면 해당 페이지에서 직접 링크된 페이지도 포함할 수 있습니다.",
      },
      pageInputLabel: "수집할 페이지 선택",
      pageInputLocked: "‘선택한 페이지만 수집’을 선택하면 활성화됩니다.",
      pageInputPlaceholder: "Notion 페이지 ID 검색 또는 입력…",
      pageInputHelp:
        "Notion의 공유 링크 전체나 32자리 페이지 ID를 붙여 넣으세요. 쉼표, 공백, 줄바꿈으로 구분해 여러 ID를 입력할 수 있습니다.",
      includeLinked: {
        label: "링크된 페이지 포함",
        description:
          "선택한 페이지에서 직접 링크된 페이지(하위 페이지, 페이지 링크 참조 등)도 수집합니다. (워크스페이스 전체를 스캔하지는 않습니다.)",
      },
      includeLinkedNoEffect:
        "워크스페이스 전체를 수집할 때는 이 옵션이 적용되지 않습니다.",
      urlInputLabel: "수집할 URL",
      urlInputPlaceholder: "https://example.com/article",
      urlInputHelp:
        "공개 HTTP(S) 링크를 입력하세요. 위의 범위 설정으로 변경되지 않은 글을 건너뛰거나 전체 새로고침을 강제할 수 있습니다.",
    },
    execution: {
      title: "실행",
      hint: "서버에서 실행되며 아래에 로그가 스트리밍됩니다.",
      run: "수동 실행",
      running: "실행 중",
      overallProgress: "전체 진행률",
      pagesCompleted: "완료된 페이지",
      basedOnProcessedTotal: "· 처리된 총계 기준",
      currentPage: "현재 페이지",
    },
  },
  syncStrategy: {
    title: "동기화 전략",
    hint: "콘텐츠를 새로고침하는 방식과 사용할 임베딩을 선택하세요.",
    method: {
      label: "동기화 방식",
      hint: "이번 실행에 포함할 페이지를 선택하세요.",
      partial: {
        label: "변경된 페이지만",
        description:
          "마지막 실행 이후 변경된 페이지만 수집합니다. 업데이트가 드물어 불필요한 실행을 피하고 싶을 때 적합합니다.",
      },
      full: {
        label: "모든 페이지 다시 수집",
        description:
          "감지된 변경과 관계없이 선택한 모든 페이지를 다시 수집합니다. 수동 새로고침이나 임베딩을 다시 만들어야 할 때 유용합니다.",
      },
    },
    embeddingModel: {
      label: "임베딩 모델",
      hint: "이번 실행에 사용할 임베딩 공간을 결정합니다.",
    },
    /** A run's ingestion type, as the recent-runs filter and table name it. */
    ingestionType: {
      full: "전체",
      partial: "부분",
    },
  },
  manualRunLog: {
    title: "실행 로그",
    noLogs: "로그 없음",
    entryCount: (count: number) => `${count}개 항목`,
    autoScroll: "최신 항목으로 자동 스크롤",
    emptyTitle: "아직 로그가 없습니다. 수집을 실행하면 항목이 채워집니다.",
    emptyHint: "실행을 시작하면 실행 로그가 여기에 스트리밍됩니다.",
    /** Lines the browser writes into the log itself; server lines arrive as-is. */
    lines: {
      supabaseRunId: (runId: string) => `Supabase 실행 ID: ${runId}`,
      finishedSuccessfully: "수동 수집이 성공적으로 완료되었습니다.",
      startWorkspace: (ingestionType: string) =>
        `워크스페이스 전체 수동 수집을 시작합니다. (유형: ${ingestionType})`,
      startSelected: (ingestionType: string, includeLinkedPages: boolean) =>
        `선택한 페이지의 수동 수집을 시작합니다. (유형: ${ingestionType}${
          includeLinkedPages ? ", 링크된 페이지 포함" : ""
        })`,
      startUrl: (ingestionType: string) =>
        `입력한 URL의 수동 수집을 시작합니다. (유형: ${ingestionType})`,
    },
  },
  manualRunSummary: {
    title: "실행 요약",
    /** The header line splits around the counts, which render as styled numbers; the spaces between parts live in the markup. */
    header: {
      failed: (errorCount: number) => `오류와 함께 완료 — 실패 ${errorCount}건`,
      processed: "처리한 문서:",
      documents: "—",
      errors: "오류",
      added: "추가 ·",
      updated: "업데이트 ·",
      skipped: "건너뜀",
      noChanges: "감지된 변경 없음",
    },
    groups: {
      documentOutcome: "문서 결과",
      indexImpact: "인덱스 영향",
      health: "상태",
    },
    tiles: {
      documentsProcessed: "처리한 문서",
      documentsUpdated: "업데이트한 문서",
      documentsAdded: "추가한 문서",
      documentsSkipped: "건너뛴 문서",
      chunksAdded: "추가한 청크",
      chunksUpdated: "업데이트한 청크",
      contentAdded: "추가한 콘텐츠",
      contentUpdated: "업데이트한 콘텐츠",
      errors: "오류",
    },
    noErrors: "감지된 오류 없음",
  },
  recentRuns: {
    title: "최근 실행",
    subtitle: "수동 및 예약 작업의 최근 수집 활동입니다.",
    confirmDelete: (runId: string, startedAt: string) =>
      `이 실행을 삭제할까요? (ID: ${runId}, 시작: ${startedAt}) 이 작업은 되돌릴 수 없습니다.`,
    errors: {
      fetchFailed: "실행 목록을 가져오지 못했습니다.",
      fetchUnexpected:
        "실행 목록을 가져오는 중 예기치 않은 오류가 발생했습니다.",
      deleteFailed: "실행을 삭제하지 못했습니다.",
      deleteUnexpected: "실행을 삭제하는 중 예기치 않은 오류가 발생했습니다.",
    },
    filters: {
      status: {
        label: "상태",
        ariaLabel: "상태별 실행 필터",
        all: "모든 상태",
      },
      type: {
        label: "유형",
        ariaLabel: "수집 유형별 실행 필터",
        all: "모든 유형",
      },
      source: {
        label: "소스",
        ariaLabel: "소스별 실행 필터",
        all: "모든 소스",
      },
      embedding: {
        label: "임베딩 모델",
        ariaLabel: "임베딩 모델별 실행 필터",
        all: "모든 모델",
      },
      startedAfter: "시작 시각 이후",
      startedBefore: "시작 시각 이전",
      reset: "보기 초기화",
      hideSkipped: "건너뛴 실행 숨기기",
    },
    table: {
      summary: {
        notLoaded: "실행 목록을 불러오지 않았습니다.",
        empty: "아직 표시할 실행이 없습니다.",
        showing: (start: string, end: string, total: string, _count: number) =>
          `전체 ${total}건 중 ${start}-${end}건을 표시합니다.`,
      },
      columns: {
        started: "시작",
        outcome: "결과",
        embedding: "임베딩",
        duration: "소요 시간",
        chunks: "청크 (+ / ~)",
        docs: "문서 (+ / ~ / −)",
        dataAdded: "추가된 데이터",
        dataUpdated: "업데이트된 데이터",
        actions: "작업",
      },
      noChanges: "변경 없음",
      chunksTitle: (added: string, updated: string) =>
        `청크 — 추가: ${added}, 업데이트: ${updated}`,
      docsTitle: (added: string, updated: string, skipped: string | null) =>
        `문서 — 추가: ${added}, 업데이트: ${updated}${
          skipped !== null ? `, 건너뜀: ${skipped}` : ""
        }`,
      actions: {
        delete: "삭제",
        deleting: "삭제 중…",
        page: "페이지",
        openPageAriaLabel: "새 탭에서 페이지 열기",
        showDetails: "실행 세부 정보 보기",
        hideDetails: "실행 세부 정보 숨기기",
      },
      unknownHistory: "읽기에 성공하기 전까지는 실행 기록을 알 수 없습니다.",
      noMatches: "필터와 일치하는 실행이 없습니다.",
      clearFilters: (activeFilterCount: number) =>
        `필터 지우기 (${activeFilterCount})`,
      noRunsRecorded: "아직 기록된 수집 실행이 없습니다.",
      previous: "이전",
      next: "다음",
      pageOf: (page: string, totalPages: string) =>
        `${page} / ${totalPages} 페이지`,
    },
  },
  /** A run's error-log button and the drawer it opens. */
  errorLog: {
    issueCount: (count: number) => `문제 ${count}건`,
    title: "오류 로그",
    titleForRun: (runId: string) => `오류 로그 · 실행 ${runId}`,
    logCount: (count: number) => `로그 ${count}건`,
    dialogLabel: "오류 로그 세부 정보",
    close: "오류 로그 세부 정보 닫기",
    empty: "기록된 오류 로그가 없습니다.",
  },
  runDetail: {
    pageId: "페이지 ID",
    rootPageId: "루트 페이지 ID",
    pageLink: "페이지 링크",
    finished: "종료",
    chunks: "청크",
    documents: "문서",
    data: "데이터",
    added: "추가",
    updated: "업데이트",
    skipped: "건너뜀",
    notes: "메모",
    issue: "문제:",
  },
  /** Labels for a stored run status, shared by the recent-runs filter and System Health. */
  runStatus: {
    inProgress: "진행 중",
    success: "성공",
    completedWithErrors: "오류와 함께 완료",
    failed: "실패",
  },
  /** How a run's embedding model is named when the stored value is missing or compacted. */
  runEmbedding: {
    unknownModel: "확인 불가 모델",
    unknown: "확인 불가",
    genericProvider: "모델",
    providers: {
      openai: "OpenAI",
      gemini: "Gemini",
      anthropic: "Anthropic",
      ollama: "Ollama",
      lmstudio: "LM Studio",
    },
  },
};
