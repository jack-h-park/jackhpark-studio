import { defineCopy } from "./define";

const backendUnavailable = (backend: string, fallbackModelId: string) =>
  `${backend} is unavailable in this environment. Using ${fallbackModelId} instead.`;

/** /admin/chat-config: the chat configuration editor. */
export const chatConfigCopy = defineCopy({
  page: {
    name: "Chat configuration",
    subtitle:
      "Which models, guardrails, retrieval settings and session presets does JackGPT answer with?",
    lastSaved: "Last saved",
    viewRawJson: "View raw JSON",
    /** Collapsible header extension that holds the allowlist card. */
    constraintsToggle: "Model & ranker constraints",
    sections: {
      prompts: {
        label: "PROMPTS",
        title: "Instruction hierarchy",
        description:
          "Define the base system prompt, summaries, cadence for responses, and guardrail fallback messaging.",
      },
      modelLimits: {
        label: "MODEL & LIMITS",
        title: "Preset controls & retrieval tuning",
        description:
          "Define the settings and safety limits for each session preset, and tune RAG document ranking weights.",
      },
      orchestration: {
        label: "ORCHESTRATION",
        title: "Runtime services",
        description:
          "Manage telemetry, caching, and other operational controls.",
      },
    },
  },
  /** Sticky bar at the bottom of the page. */
  saveBar: {
    unsavedChanges: "Unsaved changes",
    allChangesSaved: "All changes saved",
    save: "Save",
    saving: "Saving…",
  },
  save: {
    errors: {
      saveFailed: "Unable to save chat config.",
      saveFailedUnknown: "Failed to save chat configuration.",
      cacheRefreshFailed:
        "Settings saved, but the public chat cache refresh failed.",
    },
  },
  /** Names of each config part in the Reset confirmation, in page order. */
  changeSections: {
    allowlist: "Allowlist",
    coreBehavior: "Core behavior & base prompt",
    summaryPresets: "Summary presets",
    guardrails: "Guardrail keywords & fallbacks",
    numericLimits: "Numeric limits",
    ragRanking: "RAG document ranking",
    sessionPresets: "Session presets",
    retrievalModes: "Retrieval modes",
    telemetry: "Telemetry",
    caching: "Caching",
    generation: "Generation controls",
  },
  resetChanges: {
    reset: "Reset",
    confirmAriaLabel: "Confirm reset",
    /** Joins section names: "a", "a and b", "a, b and c". */
    sectionList: (sections: readonly string[]) =>
      sections.length <= 2
        ? sections.join(" and ")
        : `${sections.slice(0, -1).join(", ")} and ${sections.at(-1)}`,
    confirmPrompt: (sectionList: string) =>
      `Discard unsaved changes to ${sectionList}? This can't be undone.`,
    keepEditing: "Keep editing",
    discardChanges: "Discard changes",
  },
  rawJson: {
    ariaLabel: "Raw admin chat config",
    title: "Admin chat configuration data",
    format: "(JSON)",
    readOnly: "This is for read-only.",
    wordWrap: "Word wrap",
    close: "Close",
  },
  localBackends: {
    ollama: "Ollama",
    lmstudio: "LM Studio",
    fallback: "Local backend",
    unavailable: backendUnavailable,
  },
  allowlist: {
    title: "Allowlist",
    description: "Control which models and rankers visitors can pick.",
    backendStatus: (backend: string, configured: boolean) =>
      `${backend}: ${configured ? "Configured" : "Not configured"}`,
    legacyBadge: "Legacy",
    legacyModel: (modelId: string) =>
      `${modelId} is a legacy model — prefer a newer model.`,
    llmModels: {
      heading: "LLM models",
      cloud: "Cloud models",
      cloudEmpty: "No cloud models are available in the allowlist.",
      local: "Local models",
      localEmpty:
        "Add at least one local model to enable “Require local backend”.",
      help: "Choose which LLM models visitors can select. Values like “gpt-4o-mini” or “mistral-ollama” (legacy “mistral”) are stored and used directly.",
    },
    embeddingModels: {
      heading: "Embedding models",
      enable: (label: string) => `Enable ${label}`,
      help: "Embedding model used for RAG. This is a canonical space ID, such as “openai_te3s_v1.”",
    },
    rankers: {
      heading: "Ranker allowlist",
    },
    reverseRag: {
      label: "Allow Reverse RAG",
      description:
        "Include retrieved chunks in the prompt whenever visitors opt in.",
    },
    hyde: {
      label: "Allow HyDE",
      description:
        "Let workers add hallucination-reduction prompts before retrieval.",
    },
  },
  allowlistTile: {
    defaultTitle: (id: string) => `Use ${id}`,
  },
  caching: {
    title: "Caching",
    description: "Tune simple TTLs for chat responses and retrieval results.",
    responseTtl: {
      label: "Response cache TTL (seconds)",
      description:
        "Cache time for full chat responses. 0 disables response caching.",
    },
    retrievalTtl: {
      label: "Retrieval cache TTL (seconds)",
      description:
        "Cache time for retrieval results. 0 disables retrieval caching.",
    },
  },
  coreBehavior: {
    title: "Core behavior & base prompt",
    description:
      "Define the base system prompt plus the user-facing summary shown in the chat settings drawer.",
    rulesHeading: "Behavior rules",
    summary: {
      label: "Base system prompt summary",
      description:
        "Shown in the chat settings drawer. End users never see the full base system prompt.",
    },
    systemPrompt: {
      label: "Base system prompt (admin-only)",
    },
  },
  generation: {
    title: "Generation controls",
    description:
      "Fallback reasoning effort for supported OpenAI models. Any preset that sets its own effort overrides this. Temperature remains provider-managed for GPT-5.6.",
    reasoningEffort: "Reasoning effort",
    /** Shared with the per-preset reasoning effort select. */
    efforts: {
      providerDefault: {
        label: "Provider default",
        description: "Use the model's default reasoning setting.",
      },
      none: {
        label: "None",
        description:
          "Minimize reasoning tokens for the lowest latency and cost.",
      },
      low: {
        label: "Low",
        description: "Use limited reasoning for latency-sensitive answers.",
      },
      medium: {
        label: "Medium",
        description: "Use balanced reasoning for supported models.",
      },
      high: {
        label: "High",
        description:
          "Use more reasoning when the quality gain justifies the cost.",
      },
    },
    /** "… presets left on <strong>Inherit</strong> in Session presets. …" */
    scopeIntro:
      "Applied only to models that support reasoning effort, and only to presets left on",
    scopeInherit: "Inherit",
    scopeOutro:
      "in Session presets. Other models keep their existing behavior.",
  },
  guardrails: {
    title: "Guardrail keywords & fallbacks",
    description:
      "Define how guardrails recognize chit-chat and how the assistant responds when light conversation or command intents are detected.",
    detectionHeading: "Behavior detection",
    keywords: {
      label: "Chit-chat keywords",
      description:
        "Add keywords or phrases treated as lightweight chit-chat instead of knowledge base queries.",
    },
    fallbackHeading: "Fallback messaging",
    chitchatFallback: {
      label: "Chit-chat fallback context",
      description:
        "The concise prompt injected whenever a chit-chat intent is detected.",
    },
    commandFallback: {
      label: "Command fallback context",
      description:
        "The polite refusal context shown whenever a user asks the assistant to run actions or commands.",
    },
  },
  numericLimits: {
    title: "Numeric limits",
    description: "Guardrail the possible values session presets can reach.",
    /** Row labels; validation messages start with them so a row finds its error. */
    labels: {
      ragTopK: "RAG top K",
      similarityThreshold: "Similarity threshold",
      contextBudget: "Context token budget",
      historyBudget: "History budget",
      clipTokens: "Clip tokens",
    },
    descriptions: {
      ragTopK: "How many knowledge-base passages can be retrieved per answer.",
      similarityThreshold:
        "Minimum similarity (0–1) a passage needs to be used. Higher is stricter.",
      contextBudget:
        "Token budget for retrieved context included in each prompt.",
      historyBudget:
        "Token budget for prior conversation turns included in each prompt.",
      clipTokens: "Maximum tokens kept per message before clipping.",
    },
    columns: {
      min: "Min",
      default: "Default",
      max: "Max",
    },
    errors: {
      minAboveMax: (label: string) => `${label} min must be ≤ max.`,
      defaultOutOfRange: (label: string) =>
        `${label} default must sit within the min/max range.`,
      similarityRange: "Similarity threshold values must stay between 0 and 1.",
    },
  },
  ragRanking: {
    title: "RAG document ranking",
    description:
      "Adjust how strongly different document and persona types influence retrieval. Values multiply the base similarity score before rerankers (MMR, Cohere, etc.).",
    editMetadataLink: "Edit per-document metadata →",
    columns: {
      docType: "Doc type",
      personaType: "Persona type",
      weight: "Weight",
    },
    weightAriaLabel: (type: string) => `${type} weight`,
    docTypeHelp:
      "1.0 = neutral. Values above 1.0 make that type more likely to appear in RAG; values below 1.0 make it less likely.",
    personaHelp:
      "Use persona weights to slightly favor professional-facing documents or de-emphasize purely personal content. 1.0 = neutral.",
  },
  sessionPresets: {
    title: "Session presets",
    description: "Customize each preset so it stays within the allowed limits.",
    settingColumn: "Setting",
    enabled: "Enabled",
    rows: {
      additionalPrompt: "Additional user system prompt",
      llmModel: "LLM model",
      reasoningEffort: "Reasoning effort",
      embeddingModel: "Embedding model",
      requireLocal: "Require local backend",
      safeMode: "Safe Mode",
    },
    additionalPromptHelp:
      "System prompt appended on top of the base prompt for this preset. Up to 2000 characters.",
    llmModelAriaLabel: (preset: string) => `LLM model for ${preset}`,
    modelSubstituted: (requestedModelId: string, resolvedModelId: string) =>
      `This preset uses ${requestedModelId}, which is unavailable. It will run as ${resolvedModelId} at runtime.`,
    reasoningEffortAriaLabel: (preset: string) =>
      `Reasoning effort for ${preset}`,
    reasoningInherit: (inheritedLabel: string) => `Inherit (${inheritedLabel})`,
    reasoningInheritHint: "Follow the global Generation controls setting.",
    reasoningUnsupported: (model: string) =>
      `${model} does not support reasoning effort. This setting has no effect until this preset uses a reasoning-capable model.`,
    embeddingModelAriaLabel: (preset: string) =>
      `Embedding model for ${preset}`,
    requireLocal: {
      description: "If enabled, this preset can only run on local LLM engines.",
      cloudOnly:
        "This model is cloud-only. With “Require local backend” enabled, it will always fail.",
      backendMismatch:
        "LOCAL_LLM_BACKEND does not match this model’s backend. This preset may fail at runtime.",
    },
    safeModeDescription:
      "Turn on conservative LangChain defaults (no retrieval or enhancements) to keep the runtime responsive when dependencies are unstable.",
    retrieval: {
      heading: "Retrieval (RAG)",
      enableAriaLabel: (preset: string) =>
        `Enable retrieval (RAG) for ${preset}`,
      ragTopK: "RAG top K",
      ragTopKHint: "How many knowledge-base passages are retrieved per answer.",
      ragTopKAriaLabel: (preset: string) => `RAG top K for ${preset}`,
      similarity: "Similarity",
      similarityHint:
        "Minimum similarity (0–1) a passage needs to be used. Higher is stricter.",
      similarityAriaLabel: (preset: string) => `Similarity for ${preset}`,
      reverseRag: "Reverse RAG",
      reverseRagHint:
        "Rewrites the question before searching to recall more relevant sources.",
      hyde: "HyDE",
      hydeHint:
        "Searches with a hypothetical answer to find better-matching sources.",
      ranker: "Ranker",
      rankerAriaLabel: (preset: string) => `Ranker for ${preset}`,
      summaryLevel: "Summary level",
      summaryLevelHint:
        "How often conversation summaries run; each level maps to a turn interval in Summary presets.",
    },
    context: {
      heading: "Context & history",
      enableAriaLabel: (preset: string) =>
        `Enable context & history for ${preset}`,
      tokenBudget: "Token budget",
      tokenBudgetAriaLabel: (preset: string) => `Token budget for ${preset}`,
      historyBudget: "History budget",
      historyBudgetAriaLabel: (preset: string) =>
        `History budget for ${preset}`,
      clipTokens: "Clip tokens",
      clipTokensAriaLabel: (preset: string) => `Clip tokens for ${preset}`,
    },
  },
  summaryPresets: {
    title: "Summary presets",
    description: "Choose how often summaries run for each level.",
    levelColumn: "Summary level",
    levels: {
      low: "Low",
      medium: "Medium",
      high: "High",
    },
    everyNTurns: "Every n turns",
    everyNTurnsAriaLabel: (level: string) =>
      `Every n turns for ${level} summary`,
    turnsUnit: "turn(s)",
  },
  telemetry: {
    title: "Telemetry & tracing",
    description: "Control how much data is sent to Langfuse for analysis.",
    sampleRate: {
      label: "Sample rate",
      description: "0 = no traces, 1 = all traces, 0.1 = ~10% sampling.",
    },
    detailLevel: "Detail level",
    levels: {
      minimal: {
        label: "Minimal",
        description: "Only status, tokens, and latency.",
      },
      standard: {
        label: "Standard",
        description: "Includes the current chat config snapshot.",
      },
      verbose: {
        label: "Verbose",
        description: "Adds extra debugging metadata (e.g., candidate chunks).",
      },
    },
  },
});
