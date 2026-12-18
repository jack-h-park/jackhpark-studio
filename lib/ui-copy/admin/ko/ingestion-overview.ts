import type { Messages } from "../define";
import type { ingestionOverviewCopy } from "../ingestion-overview";

/**
 * /admin/ingestion, the read-only half: page header and section titles, System
 * Health, the dataset snapshot, lifecycle summary, RAG documents overview,
 * snapshot preview and the public-site refresh panel.
 */
export const ingestionOverviewCopyKo: Messages<typeof ingestionOverviewCopy> = {
  page: {
    name: "수집",
    /** The page header subtitle: the question the page answers. */
    subtitle:
      "RAG 코퍼스가 정상이고 최신인지, 수동 실행이 필요한지 확인합니다.",
    /** Subject of the load alert: "Some ingestion data couldn't be loaded". */
    loadSubject: "수집 데이터",
    /** The independent reads behind the page, named in the load alert. */
    readSources: {
      snapshots: "데이터셋 스냅샷",
      runs: "실행 기록",
      documentStats: "문서 수",
      lifecycle: "수명 주기 집계",
    },
    /** Shown by Recent runs when the server-side run read failed. */
    runHistoryUnreadable: "실행 기록을 읽지 못했습니다.",
  },
  sections: {
    pipelineHealth: "파이프라인 상태",
    dataset: "데이터셋",
  },
  systemHealth: {
    title: "시스템 상태",
    description:
      "오류와 건너뛴 문서는 최근 실행 기준이며, 대기열 수치는 최근 스냅샷 시점에 기록되었습니다.",
    queueState: "대기열 상태",
    tiles: {
      lastRun: "최근 실행",
      duration: "소요 시간",
      errors: "오류",
      docsSkipped: "건너뛴 문서",
      queueDepth: "대기열 길이",
      pendingRuns: "대기 중인 실행",
      retryCount: "재시도 횟수",
      lastFailure: "최근 실패",
    },
    facts: {
      lastRunId: "최근 실행 ID",
      started: "시작",
      updated: "업데이트",
      snapshotCaptured: "스냅샷 기록 시각",
      lastFailureRunId: "최근 실패 실행 ID",
      lastFailureAt: "최근 실패 시각",
    },
    status: {
      unknown: "확인 불가",
      failed: "실패",
      stale: "오래됨",
    },
    noFailures: "기록된 실패가 없습니다.",
    /** The age line under the Last run tile. */
    lastRunAge: {
      unknown: "아직 기록된 결과 없음",
      stale: (age: string, expected: string) =>
        `오래됨: 마지막 결과 ${age} 전 · 예상 실행 주기: ${expected}`,
      fresh: (age: string) => `${age} 전`,
    },
  },
  datasetSnapshot: {
    title: "데이터셋 스냅샷",
    description: "가장 최근 데이터셋 스냅샷에 기록된 합계입니다.",
    emptyHint: "다음 수집 실행이 성공하면 스냅샷 기록이 표시됩니다.",
    unavailable: "스냅샷 기록을 읽지 못해 데이터셋 상태를 확인할 수 없습니다.",
    empty:
      "스냅샷 기록이 없습니다. 수집 작업을 실행해 초기 데이터셋 상태를 기록하세요.",
    unknownModel: "알 수 없는 모델",
    metrics: {
      documents: "문서",
      chunks: "청크",
      characters: "글자 수",
    },
    meta: {
      captured: "기록 시각",
      ingestionMode: "수집 모드",
      embeddingModel: "임베딩 모델",
      sourceRun: "원본 실행",
      schemaVersion: "스키마 버전",
    },
    schemaVersionHint:
      "스냅샷 기록의 내부 형식 버전입니다. 수집 파이프라인의 데이터 구조가 바뀔 때만 변경됩니다.",
    copyRunId: {
      ariaLabel: "클립보드에 복사",
      ariaLabelCopied: "복사됨",
      title: "실행 ID 복사",
      titleCopied: "복사됨!",
    },
    trend: {
      title: "문서 추이",
      lastCaptures: (count: number) => `최근 ${count}회 기록`,
      sparklineAriaLabel: "스냅샷 추이 스파크라인",
      range: (min: string, max: string) => `범위: ${min}–${max}개 문서`,
      vsPrevious: (percent: string) => `이전 대비 ${percent}`,
      needsHistory: "추이를 보려면 기록이 더 필요합니다",
    },
    recentSnapshots: {
      title: "최근 스냅샷",
      comparing: (count: number) => `최근 ${count}회 기록을 비교합니다.`,
      rowSummary: (docs: string, chunks: string, size: string) =>
        `문서 ${docs} · 청크 ${chunks} · 글자 수 ${size}`,
      rowTitle: (row: {
        docs: string;
        docsDelta: string;
        chunks: string;
        chunksDelta: string;
        size: string;
        sizeDelta: string;
        embedding: string;
      }) =>
        `문서 ${row.docs} (Δ ${row.docsDelta}) · 청크 ${row.chunks} (Δ ${row.chunksDelta}) · 글자 수 ${row.size} (Δ ${row.sizeDelta}) · ${row.embedding}`,
      rowAriaLabel: (capturedAt: string | null, summary: string) =>
        `스냅샷 기록 시각 ${capturedAt ?? "날짜 확인 불가"} · ${summary}`,
      docsDelta: (delta: string) => `문서 ${delta}개`,
      chunksDelta: (delta: string) => `청크 ${delta}개`,
      noChange: "변화 없음",
      latest: "최신",
    },
  },
  lifecycleSummary: {
    title: "수명 주기 요약",
    unavailable: (window: string) =>
      `수명 주기 집계를 읽지 못해 누락 문서, 소프트 삭제, 인증 오류(${window}) 현황을 확인할 수 없습니다.`,
    tiles: {
      missing: (window: string) => `누락 문서 (${window})`,
      softDeleted: "소프트 삭제",
      authErrors: (window: string) => `인증 오류 (${window})`,
    },
    alerts: {
      missing: "재동기화 필요할 수 있음",
      authErrors: "소스 권한 확인",
    },
    /** Compact recent-window label, "7d". */
    windowLabel: (days: number) => `${days}일`,
  },
  ragDocumentsOverview: {
    title: "RAG 문서 개요",
    viewAll: "전체 문서 보기",
    description: "페르소나, 소스, 공개 범위별 분포입니다.",
    unavailable: "문서 수를 읽지 못해 이 분포를 확인할 수 없습니다.",
    statsUnavailable: "지금은 문서 통계를 불러올 수 없습니다.",
    tiles: {
      total: "전체 문서",
      visibility: "공개 범위",
      persona: "페르소나",
      source: "소스",
    },
    visibility: {
      public: "공개",
      private: "비공개",
      publicTitle: (count: number) => `공개: 문서 ${count}개`,
      privateTitle: (count: number) => `비공개: 문서 ${count}개`,
      none: "공개/비공개 문서 없음",
    },
    persona: {
      personal: "개인",
      professional: "업무",
      hybrid: "혼합",
      unassigned: "미지정",
      unassignedTitle: "이 문서들에는 페르소나가 설정되지 않았습니다.",
    },
    source: {
      notion: "Notion",
      url: "URL",
      unknown: "확인 불가",
      unknownTitle: (count: number) => `소스 확인 불가: 문서 ${count}개`,
      countTitle: (label: string, count: number) => `${label}: 문서 ${count}개`,
    },
    docTypes: {
      heading: "문서 유형별",
      kbArticle: "KB 문서",
      insightNote: "인사이트 노트",
      projectArticle: "프로젝트 문서",
      zeroTitle: (type: string) => `${type}: 문서 0개`,
      unknownTitle: "doc_type 누락/알 수 없음",
    },
  },
  snapshotPreview: {
    title: "스냅샷 미리보기",
    selectedFrom: "최근 스냅샷에서 선택됨",
    noTimestamp: "시각 정보 없음",
    selectPrompt: "세부 정보를 보려면 스냅샷을 선택하세요",
    fields: {
      docs: "문서",
      chunks: "청크",
      characters: "글자 수",
      embeddingModel: "임베딩 모델",
      ingestionMode: "수집 모드",
      schemaVersion: "스키마 버전",
      relatedRun: "관련 실행",
    },
    viewInRecentRuns: "최근 실행에서 보기 →",
    deltas: {
      docs: "문서 변화",
      chunks: "청크 변화",
      characters: "글자 수 변화",
    },
    /** Tooltip on a delta value: "Docs change +12". */
    deltaTitle: (label: string, value: string) => `${label} ${value}`,
  },
  publicSiteRefresh: {
    title: "공개 사이트 새로 고침",
    description:
      "Notion을 수정한 뒤 /studio 같은 정식 공개 URL 경로를 입력하면 해당 페이지 하나를 새로 고칩니다.",
    pathLabel: "공개 경로",
    submit: "이 페이지 새로 고침",
    status: {
      idle: "준비됨",
      refreshing: "새로 고치는 중",
      success: "새로 고침 완료",
      error: "오류",
    },
    messages: {
      enterPath: "공개 페이지 경로를 입력하세요.",
      refreshFailed: "이 페이지를 새로 고치지 못했습니다.",
      refreshed: (path: string) => `새로 고침 완료: ${path}`,
      refreshedChatRequested: (path: string) =>
        `새로 고침 완료: ${path}. 채팅 캐시 새로 고침을 요청했지만 반영 여부는 확인되지 않았습니다. 확인하려고 이 작업을 반복하지 마세요.`,
      refreshedChatUnverified: (path: string) =>
        `새로 고침 완료: ${path}. 채팅 캐시 반영 여부는 확인되지 않았습니다. 확인하려고 이 작업을 반복하지 마세요.`,
    },
  },
  faultCount: {
    /** A fault count of zero: an explicit all-clear, never a blank. */
    allClear: "없음",
  },
  freshness: {
    daily: "매일",
    everyDays: (days: number) => `${days}일마다`,
    everyHours: (hours: number) => `${hours}시간마다`,
    everyMinutes: (minutes: number) => `${minutes}분마다`,
    /** A compact age: "45m", "26h", "3d". */
    ageMinutes: (minutes: number) => `${minutes}분`,
    ageHours: (hours: number) => `${hours}시간`,
    ageDays: (days: number) => `${days}일`,
  },
  formats: {
    /** Character counts are labelled in characters, not bytes. */
    characters: (formatted: string) => `${formatted}자`,
    /** A run's wall time: "45s", "2m 8s". */
    durationSeconds: (seconds: number) => `${seconds}초`,
    durationMinutes: (minutes: number, seconds: number) =>
      `${minutes}분 ${seconds}초`,
    ingestionMode: {
      full: "전체 동기화",
      partial: "부분 동기화",
      incremental: "증분",
    },
  },
};
