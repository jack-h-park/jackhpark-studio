"use client";

import { AiOutlineInfoCircle } from "@react-icons/all-files/ai/AiOutlineInfoCircle";
import { memo, useState } from "react";

import type {
  ChatMessage,
  ChatRetryPreset,
} from "@/components/chat/hooks/useChatSession";
import {
  MetaCard,
  type MetaCardItem,
  MetaChip,
} from "@/components/ui/meta-card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { resolveChatErrorNotice } from "@/lib/chat/chat-error";
import { formatMessageTime } from "@/lib/chat/format-message-time";
import { retryImageThroughProxy } from "@/lib/next-image-proxy";
import {
  MODEL_PROVIDER_LABELS,
  type ModelProvider,
} from "@/lib/shared/model-provider";

import { ChatMessageActions } from "./ChatMessageActions";
import { ChatMessageFeedback } from "./ChatMessageFeedback";
import styles from "./ChatMessagesPanel.module.css";
import { ChatUserMessage } from "./ChatUserMessage";
import { ChatMessageRenderer } from "./rendering/ChatMessageRenderer";

function formatLinkLabel(rawUrl: string, maxLength = 24): string {
  try {
    const parsed = new URL(rawUrl);
    const path =
      parsed.pathname && parsed.pathname !== "/"
        ? parsed.pathname.length > maxLength
          ? `${parsed.pathname.slice(0, maxLength)}…`
          : parsed.pathname
        : "";
    return `${parsed.hostname}${path}`;
  } catch {
    return "Open link";
  }
}

const truncateText = (value: string | null | undefined, max = 60) => {
  if (!value) return "";
  return value.length <= max ? value : `${value.slice(0, max)}…`;
};

export type ChatMessageItemProps = {
  message: ChatMessage;
  isLoading?: boolean;
  loadingAssistantId?: string | null;
  showTelemetry?: boolean;
  showCitations?: boolean;
  citationLinkLength?: number;
  chatSessionId?: string | null;
};

/**
 * Meta rows are written as `condition && { … }`, so the falsy branches have to
 * be dropped before the card sees them. Taking the array as a parameter gives
 * the object literals a contextual type, which a bare `.filter(Boolean)` on an
 * inline array cannot do — that is what the `as any` here was papering over.
 */
const compactMetaItems = (
  items: Array<MetaCardItem | false | 0 | "" | null | undefined>,
): MetaCardItem[] => items.filter(Boolean) as MetaCardItem[];

function ChatMessageItemImpl({
  message: m,
  isLoading = false,
  loadingAssistantId = null,
  showTelemetry = false,
  showCitations = false,
  citationLinkLength = 24,
  chatSessionId = null,
  retryPreset,
  onRetryWithPreset,
  onRegenerate,
  onEdit,
}: ChatMessageItemProps & {
  retryPreset?: ChatRetryPreset | null;
  onRetryWithPreset?: (targetPresetId: string) => Promise<void>;
  /** Present only on the latest assistant message. */
  onRegenerate?: (() => Promise<void>) | null;
  /** Edit a user message and re-run from that turn; absent while loading. */
  onEdit?: ((messageId: string, newContent: string) => Promise<void>) | null;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const citations = m.citations && m.citations.length > 0 ? m.citations : null;
  const contextStats = m.meta?.context;
  const totalExcerptsRaw =
    contextStats?.retrieved ??
    (typeof contextStats?.included === "number" &&
    typeof contextStats?.dropped === "number"
      ? contextStats.included + contextStats.dropped
      : null);
  const totalExcerpts =
    totalExcerptsRaw !== null && totalExcerptsRaw !== undefined
      ? Math.max(totalExcerptsRaw, contextStats?.included ?? 0)
      : null;
  const contextUsageLabel =
    contextStats && totalExcerpts !== null && totalExcerpts > 0
      ? `${contextStats.included} used out of ${totalExcerpts} excerpts`
      : contextStats
        ? `${contextStats.included} excerpts`
        : null;
  const contextTokensLabel = contextStats
    ? `(${contextStats.totalTokens}${
        contextStats.contextTokenBudget
          ? ` / ${contextStats.contextTokenBudget}`
          : ""
      } tokens)`
    : null;
  const similarityThreshold =
    contextStats && typeof contextStats.similarityThreshold === "number"
      ? contextStats.similarityThreshold
      : null;
  const highestSimilarity =
    contextStats && typeof contextStats.highestSimilarity === "number"
      ? contextStats.highestSimilarity
      : null;
  const historyStats = m.meta?.history;
  const historyLabel = historyStats
    ? `${historyStats.tokens} / ${historyStats.budget} tokens${
        historyStats.trimmedTurns > 0
          ? ` (${historyStats.trimmedTurns} trimmed)`
          : ""
      }`
    : typeof m.meta?.historyTokens === "number"
      ? `${m.meta.historyTokens} tokens`
      : null;
  const historyTokensCount =
    historyStats?.tokens ?? m.meta?.historyTokens ?? null;
  const historyBudgetCount = historyStats?.budget ?? null;
  const summaryInfo = m.meta?.summaryInfo;
  const summaryConfig = m.meta?.summaryConfig;
  const summaryTriggerTokens = summaryConfig?.triggerTokens ?? null;
  const showSummaryBlock = Boolean(summaryConfig?.enabled);
  const historySummaryLabel =
    historyTokensCount !== null && summaryTriggerTokens !== null
      ? `History not summarized (${historyTokensCount} / ${summaryTriggerTokens} tokens)`
      : historyTokensCount !== null && historyBudgetCount !== null
        ? `History not summarized (${historyTokensCount} / ${historyBudgetCount} tokens)`
        : historyTokensCount !== null
          ? `History not summarized (${historyTokensCount} tokens)`
          : "History not summarized";
  const runtimeEngineLabel =
    m.meta?.provider || m.runtime?.engine === "lc"
      ? "LangChain"
      : m.runtime?.engine === "native"
        ? "Native"
        : null;

  const rawProvider = m.meta?.provider ?? m.runtime?.llmProvider;
  const runtimeLlmProviderLabel = rawProvider
    ? rawProvider === "openai"
      ? "Open AI"
      : (MODEL_PROVIDER_LABELS[rawProvider as ModelProvider] ?? rawProvider)
    : null;

  const runtimeLlmModelLabel =
    m.meta?.llmModel ??
    m.runtime?.resolvedLlmModelId ??
    m.runtime?.llmModelId ??
    m.runtime?.llmModel ??
    null;
  const runtimeLlmDisplay =
    runtimeLlmProviderLabel && runtimeLlmModelLabel
      ? `${runtimeLlmProviderLabel} / ${runtimeLlmModelLabel}`
      : (runtimeLlmModelLabel ?? runtimeLlmProviderLabel);
  const runtimeEmbeddingModelLabel =
    m.runtime?.embeddingModelId ?? m.runtime?.embeddingModel ?? null;
  const hasRuntime = Boolean(
    runtimeEngineLabel || runtimeLlmDisplay || runtimeEmbeddingModelLabel,
  );
  const hasGuardrailMeta = Boolean(contextStats);
  const enhancements = m.meta?.enhancements;
  const hasEnhancements = Boolean(enhancements);
  const telemetryReady = m.isComplete ?? true;
  const hasAnyMeta = hasRuntime || hasGuardrailMeta || hasEnhancements;

  const hasMetadata = hasAnyMeta;
  const hasCitations = citations && citations.length > 0;

  const showExpansionButton =
    (showTelemetry && hasMetadata) || (showCitations && hasCitations);

  // Offer a preset-escalation retry only when:
  // - there is a higher-recall preset to escalate to (retryPreset != null)
  // - the knowledge route ran RAG but came up short (intent=knowledge + insufficient)
  // Chitchat and command routes also set insufficient:true but skip retrieval intentionally.
  const showRetryWithPreset =
    !!retryPreset &&
    !!onRetryWithPreset &&
    m.meta?.intent === "knowledge" &&
    contextStats?.insufficient === true;

  const telemetryActive = showTelemetry && isExpanded && telemetryReady;

  const showRuntimeCard = telemetryActive && hasRuntime;
  const showGuardrailCards = telemetryActive && contextStats;
  const showEnhancementCard = telemetryActive && hasEnhancements;

  const showCitationsSection = showCitations && isExpanded && hasCitations;

  // Regular-answer surface (not diagnostics): when retrieval produced a source
  // with a preview image, show compact source cards under the answer so
  // "show me visually" requests surface the article visual for every visitor.
  const sourcePreviews = (citations ?? [])
    .filter((citation) => citation.previewImageUrl)
    .slice(0, 2);
  const showSourcePreviews =
    (m.isComplete ?? true) && sourcePreviews.length > 0;

  const isStreamingAssistant =
    m.role === "assistant" && isLoading && loadingAssistantId === m.id;
  const isAbortedAssistant =
    m.role === "assistant" && m.metrics?.aborted === true && !isStreamingAssistant;

  const errorNotice =
    m.role === "assistant" && m.isError === true
      ? resolveChatErrorNotice(m)
      : null;

  const bubble = errorNotice ? (
    <div
      role="alert"
      className={`${styles.message} ${styles.assistant} ${styles.errorNotice}`}
    >
      <p className={styles.errorTitle}>{errorNotice.title}</p>
      <p className={styles.errorHint}>{errorNotice.hint}</p>
      {errorNotice.detail && (
        <details className={styles.errorDetails}>
          <summary>Details</summary>
          <code>{errorNotice.detail}</code>
        </details>
      )}
    </div>
  ) : (
    <div
      className={`${styles.message} ${styles[m.role]} ${
        isStreamingAssistant ? styles.isLoading : ""
      }`}
    >
      {typeof m.content === "string" ? (
        <ChatMessageRenderer
          content={m.content}
          policy={isExpanded ? "diagnostics" : "lite"}
        />
      ) : (
        m.content
      )}
      {isStreamingAssistant && (
        <div className={styles.assistantLoadingIndicator} role="status">
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          {/* Not a span: the module styles every span here as a dot. */}
          <p className="sr-only">JackGPT is writing a reply…</p>
        </div>
      )}
      {isAbortedAssistant && (
        <p className={`${styles.abortedLabel} ai-text-muted`}>
          — response interrupted
        </p>
      )}
    </div>
  );

  if (m.role === "assistant") {
    return (
      <div key={m.id} className={styles.messageGroup}>
        <div className={styles.assistantRow}>
          <img
            src="/images/7FAD09AA-76ED-4C18-A8E9-34D81940A59E.png"
            alt="Jack H. Park"
            className={styles.assistantAvatar}
            aria-hidden="true"
          />
          <div className={styles.assistantContent}>
            {bubble}
            {showSourcePreviews && (
              <div className={styles.sourcePreviewRow}>
                {sourcePreviews.map((citation, index) => {
                  const title =
                    (citation.title ?? "").trim() ||
                    (citation.url ?? "").trim() ||
                    `Source ${index + 1}`;
                  const url = (citation.url ?? "").trim();
                  const cardContent = (
                    <>
                      <img
                        src={citation.previewImageUrl!}
                        alt=""
                        loading="lazy"
                        className={styles.sourcePreviewThumb}
                        // A blocked image host is recoverable, an expired
                        // Notion attachment URL is not: retry through the
                        // proxy first. Only then drop the whole card — without
                        // its visual it adds no value here (diagnostics still
                        // lists every source).
                        onError={(event) => {
                          if (retryImageThroughProxy(event.currentTarget)) {
                            return;
                          }
                          const card = event.currentTarget.parentElement;
                          if (card) {
                            card.style.display = "none";
                          }
                        }}
                      />
                      <span className={styles.sourcePreviewText}>
                        <span className={styles.sourcePreviewLabel}>
                          Source
                        </span>
                        <span className={styles.sourcePreviewTitle}>
                          {title}
                        </span>
                      </span>
                    </>
                  );
                  return url ? (
                    <a
                      key={`${m.id}-source-${index}`}
                      href={url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className={styles.sourcePreviewCard}
                    >
                      {cardContent}
                    </a>
                  ) : (
                    <span
                      key={`${m.id}-source-${index}`}
                      className={styles.sourcePreviewCard}
                    >
                      {cardContent}
                    </span>
                  );
                })}
              </div>
            )}
            {m.isComplete && (
              <ChatMessageActions
                content={m.content}
                onRegenerate={onRegenerate}
                isError={m.isError === true}
                disabled={isLoading}
              />
            )}
            {m.isComplete && !m.isError && m.traceId && (
              <ChatMessageFeedback
                traceId={m.traceId}
                messageId={m.id}
                sessionId={chatSessionId}
              />
            )}
            {m.isComplete && m.createdAt && (
              <time
                className={styles.messageTimestamp}
                dateTime={new Date(m.createdAt).toISOString()}
              >
                {formatMessageTime(m.createdAt)}
              </time>
            )}
            {(hasAnyMeta || hasCitations) && (
              <div className={styles.messageMeta}>
                {showExpansionButton && (
                  <div className={styles.telemetryCollapseRow}>
                    <button
                      type="button"
                      className="ai-meta-collapse-btn"
                      onClick={() => setIsExpanded(!isExpanded)}
                    >
                      {isExpanded ? "Hide diagnostics" : "Show diagnostics"}
                    </button>
                    {showRetryWithPreset && (
                      <button
                        type="button"
                        className="ai-meta-collapse-btn ml-2 hover:text-blue-500"
                        onClick={() =>
                          onRetryWithPreset!(retryPreset!.presetId)
                        }
                        title={`Retry using the ${retryPreset!.label} preset for broader retrieval`}
                      >
                        Retry with {retryPreset!.label}
                      </button>
                    )}
                  </div>
                )}
                {showRuntimeCard && (
                  <MetaCard
                    title="Performance"
                    variant="default"
                    items={compactMetaItems([
                        m.metrics?.totalMs && {
                          label: "LATENCY",
                          value: `${(m.metrics.totalMs / 1000).toFixed(2)}s`,
                        },
                        m.metrics?.ttftMs && {
                          label: "TTFT",
                          value: `${Math.round(m.metrics.ttftMs)}ms`,
                        },
                        (m.meta?.telemetry?.cache?.responseHit !== undefined ||
                          m.meta?.telemetry?.cache?.retrievalHit !==
                            undefined) && {
                          label: "CACHE",
                          value: (
                            <div className="flex flex-col gap-0.5">
                              {m.meta?.telemetry?.cache?.responseHit !==
                                undefined && (
                                <div>
                                  Resp:{" "}
                                  {m.meta.telemetry.cache.responseHit
                                    ? "HIT"
                                    : "MISS"}
                                </div>
                              )}
                              {m.meta?.telemetry?.cache?.retrievalHit !==
                                undefined && (
                                <div>
                                  Retr:{" "}
                                  {m.meta.telemetry.cache.retrievalHit
                                    ? "HIT"
                                    : "MISS"}
                                </div>
                              )}
                            </div>
                          ),
                        },
                      ])
                    }
                  />
                )}
                {showRuntimeCard && (
                  <MetaCard
                    title="Engine & Model"
                    variant="runtime"
                    items={compactMetaItems([
                        runtimeEngineLabel && {
                          label: "ENGINE",
                          value: runtimeEngineLabel,
                        },
                        runtimeLlmDisplay && {
                          label: "LLM",
                          value: runtimeLlmDisplay,
                        },
                        runtimeEmbeddingModelLabel && {
                          label: "EMBEDDING",
                          value: runtimeEmbeddingModelLabel,
                        },
                      ])
                    }
                  />
                )}
                {showGuardrailCards && (
                  <MetaCard
                    title="Guardrails"
                    variant="guardrail"
                    items={compactMetaItems([
                        {
                          label: "ROUTE",
                          value: m.meta!.reason ?? m.meta!.intent,
                        },
                        {
                          label: "CONTEXT",
                          value: (
                            <>
                              {contextUsageLabel}
                              {contextTokensLabel
                                ? ` ${contextTokensLabel}`
                                : ""}
                            </>
                          ),
                          isWarning: contextStats.insufficient,
                        },
                        historyLabel && {
                          label: "HISTORY",
                          value: historyLabel,
                        },
                        similarityThreshold !== null && {
                          label: "SIMILARITY",
                          value: (
                            <>
                              {highestSimilarity !== null
                                ? highestSimilarity.toFixed(3)
                                : "—"}{" "}
                              / min {similarityThreshold.toFixed(2)}
                              {contextStats.insufficient
                                ? " (Insufficient)"
                                : ""}
                            </>
                          ),
                          isWarning: contextStats.insufficient,
                        },
                      ])
                    }
                    footer={
                      <>
                        {showSummaryBlock && (
                          <div className="flex flex-col gap-0.5 w-full mt-2.5">
                            <div className="ai-meta-card-label">SUMMARY</div>
                            <div className="flex items-center gap-1">
                              <div className="ai-meta-card-value">
                                {summaryInfo
                                  ? `History summarized (${summaryInfo.originalTokens} → ${summaryInfo.summaryTokens} tokens)`
                                  : historySummaryLabel}
                              </div>
                              {summaryInfo && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="ai-info-icon">
                                      <AiOutlineInfoCircle />
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    {`${summaryInfo.trimmedTurns} of ${summaryInfo.maxTurns} turns summarized`}
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </div>
                        )}
                        {m.meta?.summaryApplied && (
                          <div className="mt-2 text-right">
                            <MetaChip>Summary applied</MetaChip>
                          </div>
                        )}
                      </>
                    }
                  />
                )}
                {showEnhancementCard && (
                  <MetaCard
                    title="Enhancements"
                    variant="enhancements"
                    items={[
                      {
                        label: "REVERSE RAG",
                        value: (
                          <div className="flex items-center gap-1">
                            {enhancements?.reverseRag ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="cursor-help">
                                    {enhancements.reverseRag.enabled
                                      ? enhancements.reverseRag.mode
                                      : "off"}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {`mode: ${enhancements.reverseRag.mode}\noriginal: ${enhancements.reverseRag.original}\nrewritten: ${enhancements.reverseRag.rewritten}`}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              "off"
                            )}
                            {enhancements?.reverseRag?.enabled && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="ai-info-icon">
                                    <AiOutlineInfoCircle />
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {`original: ${truncateText(
                                    enhancements.reverseRag.original,
                                    40,
                                  )}\nrewritten: ${truncateText(
                                    enhancements.reverseRag.rewritten,
                                    40,
                                  )}`}
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        ),
                      },
                      {
                        label: "HyDE",
                        value: enhancements?.hyde?.enabled ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="cursor-help">
                                {enhancements.hyde.generated
                                  ? truncateText(enhancements.hyde.generated, 40)
                                  : "generated"}
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              {enhancements.hyde.generated ?? ""}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          "off"
                        ),
                      },
                      {
                        label: "RANKER",
                        value: enhancements?.ranker?.mode ?? "none",
                      },
                    ]}
                  />
                )}
              </div>
            )}
            {showCitationsSection && (
              <div className={styles.messageCitationsPanel}>
                {m.citationMeta && (
                  <div className={styles.citationMetaBanner}>
                    <span>
                      Showing {m.citationMeta.uniqueDocs} document
                      {m.citationMeta.uniqueDocs > 1 ? "s" : ""} (
                      {m.citationMeta.topKChunks
                        ? `Top ${m.citationMeta.topKChunks} chunks → grouped into ${m.citationMeta.uniqueDocs} documents`
                        : "Chunks grouped by document"}
                      )
                    </span>
                  </div>
                )}
                <ol className={styles.messageCitations}>
                  {citations.map((citation, index) => {
                    const title =
                      (citation.title ?? "").trim() ||
                      (citation.url ?? "").trim() ||
                      `Document ${index + 1}`;
                    const url = (citation.url ?? "").trim();
                    const docMetaDetails = [
                      citation.docType ? `Doc type: ${citation.docType}` : null,
                      citation.personaType
                        ? `Persona: ${citation.personaType}`
                        : null,
                    ].filter(Boolean);
                    const relevance = Number.isFinite(citation.normalizedScore)
                      ? citation.normalizedScore
                      : 0;
                    const excerptLabel =
                      citation.excerptCount > 1
                        ? `${citation.excerptCount} excerpts`
                        : "1 excerpt";
                    return (
                      <li
                        key={`${m.id}-citation-${index}`}
                        className={styles.citationItem}
                      >
                        <div className={styles.citationHeader}>
                          <span className={styles.citationIndex}>
                            {index + 1}
                          </span>
                          {citation.previewImageUrl && (
                            <img
                              src={citation.previewImageUrl}
                              alt=""
                              loading="lazy"
                              className={styles.citationThumbnail}
                              // Retry through the proxy (blocked host), then
                              // degrade to no thumbnail (expired URL).
                              onError={(event) => {
                                if (
                                  retryImageThroughProxy(event.currentTarget)
                                ) {
                                  return;
                                }
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          )}
                          <div className={styles.citationTitleBlock}>
                            <div className={styles.citationTitle}>
                              {title}
                              {url && (
                                <>
                                  {" "}
                                  <a
                                    href={url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                  >
                                    {formatLinkLabel(url, citationLinkLength)}
                                  </a>
                                </>
                              )}
                            </div>
                            {docMetaDetails.length > 0 && (
                              <div className={styles.citationDocMeta}>
                                {docMetaDetails.join(" · ")}
                              </div>
                            )}
                          </div>
                          <div className={styles.citationRelevance}>
                            <span>Relevance: {relevance}/100</span>
                            <span className={styles.citationSubtext}>
                              (score {citation.finalScore.toFixed(4)})
                            </span>
                          </div>
                        </div>
                        <div className={styles.citationBadgeRow}>
                          <span
                            className={styles.citationMultiplier}
                            title="Multiplier applied to similarity score based on document metadata."
                          >
                            Persona/type multiplier: {citation.weight.toFixed(2)}
                          </span>
                          <span className={styles.citationExcerptCount}>
                            {excerptLabel}
                          </span>
                        </div>
                        <details className={styles.citationDetails}>
                          <summary>Details</summary>
                          <div className={styles.citationDetailGrid}>
                            <div>
                              <div className={styles.citationDetailLabel}>
                                Similarity max
                              </div>
                              <div>{citation.similarityMax.toFixed(4)}</div>
                            </div>
                            <div>
                              <div className={styles.citationDetailLabel}>
                                Similarity avg
                              </div>
                              <div>{citation.similarityAvg.toFixed(4)}</div>
                            </div>
                            <div>
                              <div className={styles.citationDetailLabel}>
                                Weight
                              </div>
                              <div>{citation.weight.toFixed(2)}</div>
                            </div>
                            <div>
                              <div className={styles.citationDetailLabel}>
                                Final score
                              </div>
                              <div>{citation.finalScore.toFixed(4)}</div>
                            </div>
                            <div>
                              <div className={styles.citationDetailLabel}>
                                Normalized
                              </div>
                              <div>{citation.normalizedScore}/100</div>
                            </div>
                          </div>
                          <div className={styles.citationChunkList}>
                            {citation.chunks.map((chunk) => (
                              <article
                                key={`${citation.docId ?? index}-${chunk.chunkIndex}`}
                                className={styles.citationChunkItem}
                              >
                                <p className={styles.citationChunkSnippet}>
                                  {chunk.snippet}
                                </p>
                                <div className={styles.citationChunkMeta}>
                                  {`similarity ${chunk.similarity.toFixed(
                                    3,
                                  )} · final ${chunk.finalScore.toFixed(3)}`}
                                </div>
                              </article>
                            ))}
                          </div>
                          <p className={styles.citationChunkNotice}>
                            This document contributed {citation.excerptCount} of
                            the top-
                            {m.citationMeta?.topKChunks ??
                              citation.excerptCount}{" "}
                            retrieved chunks.
                          </p>
                        </details>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div key={m.id} className={styles.messageGroup}>
      <ChatUserMessage message={m} bubble={bubble} onEdit={onEdit} />
    </div>
  );
}

// A keystroke in the chat input re-renders the whole shell, and without this
// every message re-rendered with it. Props are stable per message, so a shallow
// compare keeps typing off the transcript's render path.
export const ChatMessageItem = memo(ChatMessageItemImpl);
