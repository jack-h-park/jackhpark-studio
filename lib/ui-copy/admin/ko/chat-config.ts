import type { chatConfigCopy } from "../chat-config";
import type { Messages } from "../define";

const backendUnavailable = (backend: string, fallbackModelId: string) =>
  `이 환경에서는 ${backend} 백엔드를 사용할 수 없습니다. 대신 ${fallbackModelId} 모델을 사용합니다.`;

/** /admin/chat-config: the chat configuration editor. */
export const chatConfigCopyKo: Messages<typeof chatConfigCopy> = {
  page: {
    name: "채팅 구성",
    subtitle:
      "JackGPT는 어떤 모델, 가드레일, 검색 설정, 세션 프리셋으로 답변합니까?",
    lastSaved: "마지막 저장",
    viewRawJson: "원본 JSON 보기",
    /** Collapsible header extension that holds the allowlist card. */
    constraintsToggle: "모델 및 랭커 제약",
    sections: {
      prompts: {
        label: "프롬프트",
        title: "지시 계층",
        description:
          "기본 시스템 프롬프트, 요약, 응답 주기, 가드레일 대체 메시지를 정의합니다.",
      },
      modelLimits: {
        label: "모델 및 한도",
        title: "프리셋 제어 및 검색 튜닝",
        description:
          "세션 프리셋별 설정과 안전 한도를 정의하고, RAG 문서 순위 가중치를 조정합니다.",
      },
      orchestration: {
        label: "오케스트레이션",
        title: "런타임 서비스",
        description: "텔레메트리, 캐싱 및 기타 운영 제어를 관리합니다.",
      },
    },
  },
  /** Sticky bar at the bottom of the page. */
  saveBar: {
    unsavedChanges: "저장하지 않은 변경 사항",
    allChangesSaved: "모든 변경 사항 저장됨",
    save: "저장",
    saving: "저장 중…",
  },
  save: {
    errors: {
      saveFailed: "채팅 구성을 저장하지 못했습니다.",
      saveFailedUnknown: "채팅 구성을 저장하지 못했습니다.",
      cacheRefreshFailed:
        "설정은 저장했지만 공개 채팅 캐시를 새로 고치지 못했습니다.",
    },
  },
  /** Names of each config part in the Reset confirmation, in page order. */
  changeSections: {
    allowlist: "허용 목록",
    coreBehavior: "핵심 동작 및 기본 프롬프트",
    summaryPresets: "요약 프리셋",
    guardrails: "가드레일 키워드 및 대체 응답",
    numericLimits: "수치 한도",
    ragRanking: "RAG 문서 순위",
    sessionPresets: "세션 프리셋",
    retrievalModes: "검색 모드",
    telemetry: "텔레메트리",
    caching: "캐싱",
    generation: "생성 제어",
  },
  resetChanges: {
    reset: "초기화",
    confirmAriaLabel: "초기화 확인",
    /** Joins section names: "a", "a and b", "a, b and c". */
    sectionList: (sections: readonly string[]) => sections.join(", "),
    confirmPrompt: (sectionList: string) =>
      `다음 항목의 저장하지 않은 변경 사항을 버리시겠습니까? ${sectionList}. 이 작업은 되돌릴 수 없습니다.`,
    keepEditing: "계속 편집",
    discardChanges: "변경 사항 버리기",
  },
  rawJson: {
    ariaLabel: "Admin 채팅 구성 원본",
    title: "Admin 채팅 구성 데이터",
    format: "(JSON)",
    readOnly: "읽기 전용입니다.",
    wordWrap: "자동 줄 바꿈",
    close: "닫기",
  },
  localBackends: {
    ollama: "Ollama",
    lmstudio: "LM Studio",
    fallback: "로컬 백엔드",
    unavailable: backendUnavailable,
  },
  allowlist: {
    title: "허용 목록",
    description: "방문자가 선택할 수 있는 모델과 랭커를 제어합니다.",
    backendStatus: (backend: string, configured: boolean) =>
      `${backend}: ${configured ? "구성됨" : "구성 안 됨"}`,
    legacyBadge: "레거시",
    legacyModel: (modelId: string) =>
      `${modelId} 모델은 레거시 모델입니다 — 최신 모델을 사용하십시오.`,
    llmModels: {
      heading: "LLM 모델",
      cloud: "클라우드 모델",
      cloudEmpty: "허용 목록에 사용할 수 있는 클라우드 모델이 없습니다.",
      local: "로컬 모델",
      localEmpty:
        "“로컬 백엔드 필수”를 사용하려면 로컬 모델을 하나 이상 추가하십시오.",
      help: "방문자가 선택할 수 있는 LLM 모델을 고릅니다. “gpt-4o-mini”나 “mistral-ollama”(레거시 “mistral”) 같은 값은 그대로 저장되어 사용됩니다.",
    },
    embeddingModels: {
      heading: "임베딩 모델",
      enable: (label: string) => `${label} 사용`,
      help: "RAG에 사용하는 임베딩 모델입니다. “openai_te3s_v1” 같은 정규 공간 ID입니다.",
    },
    rankers: {
      heading: "랭커 허용 목록",
    },
    reverseRag: {
      label: "Reverse RAG 허용",
      description: "방문자가 선택하면 검색된 청크를 프롬프트에 포함합니다.",
    },
    hyde: {
      label: "HyDE 허용",
      description:
        "검색 전에 워커가 환각 감소 프롬프트를 추가할 수 있게 합니다.",
    },
  },
  allowlistTile: {
    defaultTitle: (id: string) => `${id} 사용`,
  },
  caching: {
    title: "캐싱",
    description: "채팅 응답과 검색 결과의 간단한 TTL을 조정합니다.",
    responseTtl: {
      label: "응답 캐시 TTL(초)",
      description:
        "전체 채팅 응답의 캐시 시간입니다. 0이면 응답 캐싱을 끕니다.",
    },
    retrievalTtl: {
      label: "검색 캐시 TTL(초)",
      description: "검색 결과의 캐시 시간입니다. 0이면 검색 캐싱을 끕니다.",
    },
  },
  coreBehavior: {
    title: "핵심 동작 및 기본 프롬프트",
    description:
      "기본 시스템 프롬프트와 채팅 설정 서랍에 표시되는 사용자용 요약을 정의합니다.",
    rulesHeading: "동작 규칙",
    summary: {
      label: "기본 시스템 프롬프트 요약",
      description:
        "채팅 설정 서랍에 표시됩니다. 최종 사용자에게는 전체 기본 시스템 프롬프트가 보이지 않습니다.",
    },
    systemPrompt: {
      label: "기본 시스템 프롬프트(관리자 전용)",
    },
  },
  generation: {
    title: "생성 제어",
    description:
      "지원되는 OpenAI 모델의 기본 추론 강도입니다. 자체 강도를 지정한 프리셋은 이 값을 무시합니다. GPT-5.6의 temperature는 계속 제공자가 관리합니다.",
    reasoningEffort: "추론 강도",
    /** Shared with the per-preset reasoning effort select. */
    efforts: {
      providerDefault: {
        label: "제공자 기본값",
        description: "모델의 기본 추론 설정을 사용합니다.",
      },
      none: {
        label: "없음",
        description: "추론 토큰을 최소화해 지연 시간과 비용을 가장 낮춥니다.",
      },
      low: {
        label: "낮음",
        description: "지연 시간이 중요한 답변에 제한된 추론을 사용합니다.",
      },
      medium: {
        label: "보통",
        description: "지원되는 모델에 균형 잡힌 추론을 사용합니다.",
      },
      high: {
        label: "높음",
        description:
          "품질 향상이 비용을 정당화할 때 추론을 더 많이 사용합니다.",
      },
    },
    /** "… presets left on <strong>Inherit</strong> in Session presets. …" */
    scopeIntro:
      "추론 강도를 지원하는 모델에만 적용되며, 세션 프리셋에서 설정값이",
    scopeInherit: "상속",
    scopeOutro:
      "상태인 프리셋에만 적용됩니다. 다른 모델은 기존 동작을 유지합니다.",
  },
  guardrails: {
    title: "가드레일 키워드 및 대체 응답",
    description:
      "가드레일이 잡담을 인식하는 방식과, 가벼운 대화나 명령 의도가 감지될 때 어시스턴트가 응답하는 방식을 정의합니다.",
    detectionHeading: "동작 감지",
    keywords: {
      label: "잡담 키워드",
      description:
        "지식 베이스 질의가 아닌 가벼운 잡담으로 처리할 키워드나 문구를 추가합니다.",
    },
    fallbackHeading: "대체 메시지",
    chitchatFallback: {
      label: "잡담 대체 컨텍스트",
      description: "잡담 의도가 감지될 때마다 주입되는 간결한 프롬프트입니다.",
    },
    commandFallback: {
      label: "명령 대체 컨텍스트",
      description:
        "사용자가 어시스턴트에게 작업이나 명령 실행을 요청할 때마다 표시되는 정중한 거절 컨텍스트입니다.",
    },
  },
  numericLimits: {
    title: "수치 한도",
    description: "세션 프리셋이 가질 수 있는 값의 범위를 제한합니다.",
    /** Row labels; validation messages start with them so a row finds its error. */
    labels: {
      ragTopK: "RAG top K",
      similarityThreshold: "유사도 임계값",
      contextBudget: "컨텍스트 토큰 예산",
      historyBudget: "대화 기록 예산",
      clipTokens: "잘라내기 토큰",
    },
    descriptions: {
      ragTopK: "답변 하나당 검색할 수 있는 지식 베이스 구절 수입니다.",
      similarityThreshold:
        "구절이 사용되는 데 필요한 최소 유사도(0–1)입니다. 높을수록 엄격합니다.",
      contextBudget: "각 프롬프트에 포함되는 검색 컨텍스트의 토큰 예산입니다.",
      historyBudget: "각 프롬프트에 포함되는 이전 대화 턴의 토큰 예산입니다.",
      clipTokens: "메시지별로 잘라내기 전에 유지하는 최대 토큰 수입니다.",
    },
    columns: {
      min: "최솟값",
      default: "기본값",
      max: "최댓값",
    },
    errors: {
      minAboveMax: (label: string) =>
        `${label} 최솟값은 최댓값 이하여야 합니다.`,
      defaultOutOfRange: (label: string) =>
        `${label} 기본값은 최솟값과 최댓값 범위 안에 있어야 합니다.`,
      similarityRange: "유사도 임계값은 0에서 1 사이여야 합니다.",
    },
  },
  ragRanking: {
    title: "RAG 문서 순위",
    description:
      "문서 유형과 페르소나 유형이 검색에 미치는 영향의 크기를 조정합니다. 값은 리랭커(MMR, Cohere 등) 적용 전 기본 유사도 점수에 곱해집니다.",
    editMetadataLink: "문서별 메타데이터 편집 →",
    columns: {
      docType: "문서 유형",
      personaType: "페르소나 유형",
      weight: "가중치",
    },
    weightAriaLabel: (type: string) => `${type} 가중치`,
    docTypeHelp:
      "1.0 = 중립. 1.0보다 크면 해당 유형이 RAG에 더 자주 나타나고, 1.0보다 작으면 덜 나타납니다.",
    personaHelp:
      "페르소나 가중치로 업무용 문서를 약간 우대하거나 순수 개인 콘텐츠의 비중을 낮춥니다. 1.0 = 중립.",
  },
  sessionPresets: {
    title: "세션 프리셋",
    description: "허용 한도 안에서 각 프리셋을 맞춤 설정합니다.",
    settingColumn: "설정",
    enabled: "사용",
    rows: {
      additionalPrompt: "추가 사용자 시스템 프롬프트",
      llmModel: "LLM 모델",
      reasoningEffort: "추론 강도",
      embeddingModel: "임베딩 모델",
      requireLocal: "로컬 백엔드 필수",
      safeMode: "Safe Mode",
    },
    additionalPromptHelp:
      "이 프리셋에서 기본 프롬프트 위에 덧붙는 시스템 프롬프트입니다. 최대 2000자입니다.",
    llmModelAriaLabel: (preset: string) => `${preset} 프리셋의 LLM 모델`,
    modelSubstituted: (requestedModelId: string, resolvedModelId: string) =>
      `이 프리셋은 사용할 수 없는 ${requestedModelId} 모델을 사용합니다. 런타임에는 ${resolvedModelId} 모델로 실행됩니다.`,
    reasoningEffortAriaLabel: (preset: string) =>
      `${preset} 프리셋의 추론 강도`,
    reasoningInherit: (inheritedLabel: string) => `상속 (${inheritedLabel})`,
    reasoningInheritHint: "전역 생성 제어 설정을 따릅니다.",
    reasoningUnsupported: (model: string) =>
      `${model} 모델은 추론 강도를 지원하지 않습니다. 이 프리셋이 추론을 지원하는 모델을 사용하기 전까지 이 설정은 효과가 없습니다.`,
    embeddingModelAriaLabel: (preset: string) =>
      `${preset} 프리셋의 임베딩 모델`,
    requireLocal: {
      description: "사용하면 이 프리셋은 로컬 LLM 엔진에서만 실행됩니다.",
      cloudOnly:
        "이 모델은 클라우드 전용입니다. “로컬 백엔드 필수”를 사용하면 항상 실패합니다.",
      backendMismatch:
        "LOCAL_LLM_BACKEND가 이 모델의 백엔드와 일치하지 않습니다. 이 프리셋은 런타임에 실패할 수 있습니다.",
    },
    safeModeDescription:
      "의존 서비스가 불안정할 때 런타임 응답성을 유지하도록 보수적인 LangChain 기본값(검색 및 향상 기능 없음)을 켭니다.",
    retrieval: {
      heading: "검색 (RAG)",
      enableAriaLabel: (preset: string) => `${preset} 프리셋의 검색 (RAG) 사용`,
      ragTopK: "RAG top K",
      ragTopKHint: "답변 하나당 검색하는 지식 베이스 구절 수입니다.",
      ragTopKAriaLabel: (preset: string) => `${preset} 프리셋의 RAG top K`,
      similarity: "유사도",
      similarityHint:
        "구절이 사용되는 데 필요한 최소 유사도(0–1)입니다. 높을수록 엄격합니다.",
      similarityAriaLabel: (preset: string) => `${preset} 프리셋의 유사도`,
      reverseRag: "Reverse RAG",
      reverseRagHint:
        "검색 전에 질문을 다시 써서 관련 출처를 더 많이 찾습니다.",
      hyde: "HyDE",
      hydeHint: "가상의 답변으로 검색해 더 잘 맞는 출처를 찾습니다.",
      ranker: "랭커",
      rankerAriaLabel: (preset: string) => `${preset} 프리셋의 랭커`,
      summaryLevel: "요약 수준",
      summaryLevelHint:
        "대화 요약을 실행하는 빈도입니다. 각 수준은 요약 프리셋의 턴 간격에 대응합니다.",
    },
    context: {
      heading: "컨텍스트 및 대화 기록",
      enableAriaLabel: (preset: string) =>
        `${preset} 프리셋의 컨텍스트 및 대화 기록 사용`,
      tokenBudget: "토큰 예산",
      tokenBudgetAriaLabel: (preset: string) => `${preset} 프리셋의 토큰 예산`,
      historyBudget: "대화 기록 예산",
      historyBudgetAriaLabel: (preset: string) =>
        `${preset} 프리셋의 대화 기록 예산`,
      clipTokens: "잘라내기 토큰",
      clipTokensAriaLabel: (preset: string) =>
        `${preset} 프리셋의 잘라내기 토큰`,
    },
  },
  summaryPresets: {
    title: "요약 프리셋",
    description: "수준별로 요약을 실행할 빈도를 선택합니다.",
    levelColumn: "요약 수준",
    levels: {
      low: "낮음",
      medium: "보통",
      high: "높음",
    },
    everyNTurns: "n턴마다",
    everyNTurnsAriaLabel: (level: string) => `${level} 요약의 n턴 간격`,
    turnsUnit: "턴",
  },
  telemetry: {
    title: "텔레메트리 및 추적",
    description: "분석을 위해 Langfuse로 보내는 데이터 양을 제어합니다.",
    sampleRate: {
      label: "샘플링 비율",
      description: "0 = 추적 없음, 1 = 모든 추적, 0.1 = 약 10% 샘플링.",
    },
    detailLevel: "상세 수준",
    levels: {
      minimal: {
        label: "최소",
        description: "상태, 토큰, 지연 시간만 포함합니다.",
      },
      standard: {
        label: "표준",
        description: "현재 채팅 구성 스냅샷을 포함합니다.",
      },
      verbose: {
        label: "상세",
        description: "추가 디버깅 메타데이터(예: 후보 청크)를 더합니다.",
      },
    },
  },
};
