"use client";

import { FiClock } from "@react-icons/all-files/fi/FiClock";
import { FiCopy } from "@react-icons/all-files/fi/FiCopy";
import { FiDatabase } from "@react-icons/all-files/fi/FiDatabase";
import { type JSX, type ReactNode, useState } from "react";

import type { DatasetSnapshotOverview } from "@/lib/admin/ingestion-types";
import type { Tone } from "@/lib/tone";
import type { AdminCopy } from "@/lib/ui-copy/admin";
import { AdminUnavailableNote } from "@/components/admin/states/AdminLoadAlert";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { DashboardStatTile } from "@/components/ui/dashboard-stat-tile";
import { GridPanel } from "@/components/ui/grid-panel";
import { HeadingWithIcon } from "@/components/ui/heading-with-icon";
import { cn } from "@/components/ui/utils";
import { formatCharacterCount, formatCharacterSize } from "@/lib/admin/format";
import {
  buildSparklineData,
  formatDeltaLabel,
  formatIngestionModeLabel,
  formatKpiValue,
  formatPercentChange,
  numberFormatter,
  SNAPSHOT_HISTORY_LIMIT,
} from "@/lib/admin/ingestion-formatters";
import { formatEmbeddingSpaceLabel } from "@/lib/admin/recent-runs-filters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import styles from "./DatasetSnapshotSection.module.css";

const formatEmbeddingDisplayLabel = (
  label: string | null | undefined,
  copy: AdminCopy,
) => {
  if (!label) {
    return copy.ingestion.datasetSnapshot.unknownModel;
  }
  const versionMatch = label.match(/\(.*\)$/);
  const version = versionMatch?.[0] ?? "";
  const base = version
    ? label.slice(0, label.length - version.length).trim()
    : label;
  const [provider, ...rest] = base.split(" ");
  if (!provider || rest.length === 0) {
    return label;
  }
  const model = rest.join(" ").replace(/^text-embedding-/, "");
  const trimmed = `${provider} ${model}`.split(/\s+/).join(" ").trim() || label;
  return version ? `${trimmed} ${version}` : trimmed;
};

const formatDeltaOrDash = (value: number | null | undefined) => {
  const formatted = formatDeltaLabel(value ?? null);
  return formatted ?? "—";
};

const formatSignedCharacterDelta = (
  value: number | null | undefined,
  copy: AdminCopy,
) => {
  if (!value) {
    return "—";
  }
  const formatted = formatCharacterSize(Math.abs(value), copy);
  return `${value > 0 ? "+" : "-"}${formatted}`;
};

export type SnapshotEntry = DatasetSnapshotOverview["history"][number];

const formatSnapshotRowSummary = (entry: SnapshotEntry, copy: AdminCopy) => {
  const docs = numberFormatter.format(entry.totalDocuments);
  const chunks = numberFormatter.format(entry.totalChunks);
  const size = formatCharacterSize(entry.totalCharacters, copy);
  return copy.ingestion.datasetSnapshot.recentSnapshots.rowSummary(
    docs,
    chunks,
    size,
  );
};

const formatDeltaTitleValue = (value: number | null | undefined) => {
  if (value === null || value === undefined) {
    return "0";
  }
  return value >= 0 ? `+${value}` : `${value}`;
};

const formatCharacterDeltaTitleValue = (
  value: number | null | undefined,
  copy: AdminCopy,
) => {
  if (!value) {
    return copy.ingestion.formats.characters("0");
  }
  return `${value > 0 ? "+" : "-"}${formatCharacterSize(Math.abs(value), copy)}`;
};

const formatSnapshotRowTitle = (
  entry: SnapshotEntry,
  embedding: string,
  copy: AdminCopy,
) => {
  const docs = numberFormatter.format(entry.totalDocuments);
  const chunks = numberFormatter.format(entry.totalChunks);
  const size = formatCharacterSize(entry.totalCharacters, copy);
  const docDelta = formatDeltaTitleValue(entry.deltaDocuments);
  const chunkDelta = formatDeltaTitleValue(entry.deltaChunks);
  const sizeDelta = formatCharacterDeltaTitleValue(
    entry.deltaCharacters ?? 0,
    copy,
  );
  return copy.ingestion.datasetSnapshot.recentSnapshots.rowTitle({
    docs,
    docsDelta: docDelta,
    chunks,
    chunksDelta: chunkDelta,
    size,
    sizeDelta,
    embedding,
  });
};

const combineDeltaAndPct = (
  delta: string | null,
  pct: string | null,
): string | null => {
  if (!delta) return null;
  if (pct) return `${delta} (${pct})`;
  return delta;
};

type DatasetMetricDelta = {
  text: string;
  tone?: Tone;
};

type DatasetSnapshotSectionProps = {
  overview: DatasetSnapshotOverview;
  selectedSnapshotId?: string | null;
  onSelectSnapshot?: (snapshot: SnapshotEntry) => void;
};

function DatasetMetricTile({
  label,
  value,
  delta,
}: {
  label: ReactNode;
  value: ReactNode;
  delta?: DatasetMetricDelta;
}): JSX.Element {
  return (
    <DashboardStatTile
      label={label}
      value={value}
      delta={delta}
      className={styles.kpiTile}
      deltaClassName={cn(styles.kpiHelperText, styles.kpiDeltaText)}
      sectionHint="Dataset Snapshot"
    />
  );
}

function CopyButton({ text }: { text: string }): JSX.Element {
  const copy = useAdminCopy().ingestion.datasetSnapshot;
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={
        copied ? copy.copyRunId.ariaLabelCopied : copy.copyRunId.ariaLabel
      }
      title={copied ? copy.copyRunId.titleCopied : copy.copyRunId.title}
      className={styles.copyButton}
    >
      <FiCopy className="h-3 w-3" aria-hidden="true" />
    </button>
  );
}

export function DatasetSnapshotSection({
  overview,
  selectedSnapshotId,
  onSelectSnapshot,
}: DatasetSnapshotSectionProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.datasetSnapshot;
  const recentCopy = copy.recentSnapshots;
  const { latest, history } = overview;
  const embeddingLabel = latest
    ? formatEmbeddingSpaceLabel(latest.embeddingSpaceId, adminCopy)
    : copy.unknownModel;
  const previous = history.length > 1 ? history[1] : null;
  const percentChange =
    latest && previous
      ? formatPercentChange(latest.totalDocuments, previous.totalDocuments)
      : null;
  const isPositiveChange = percentChange?.startsWith("+") ?? false;
  const sparklineData = buildSparklineData(
    history.toReversed().map((entry) => entry.totalDocuments),
  );

  const historyList = history.slice(0, SNAPSHOT_HISTORY_LIMIT);

  if (!latest) {
    return (
      <section className="ai-card space-y-4 p-6">
        <CardHeader>
          <CardTitle icon={<FiDatabase aria-hidden="true" />}>
            {copy.title}
          </CardTitle>
          {overview.loadFailed ? null : (
            <p className="ai-card-description">{copy.emptyHint}</p>
          )}
        </CardHeader>
        <CardContent>
          {overview.loadFailed ? (
            <AdminUnavailableNote>{copy.unavailable}</AdminUnavailableNote>
          ) : (
            <div className="ai-meta-text pl-4 text-center">
              <p>{copy.empty}</p>
            </div>
          )}
        </CardContent>
      </section>
    );
  }

  const documentValue = formatKpiValue(latest.totalDocuments);
  const chunkValue = formatKpiValue(latest.totalChunks);
  const characterPrimaryValue = formatCharacterSize(
    latest.totalCharacters,
    adminCopy,
  );
  const characterDetailLabel = formatCharacterCount(
    latest.totalCharacters,
    adminCopy,
  );
  const displayEmbeddingLabel = formatEmbeddingDisplayLabel(
    embeddingLabel,
    adminCopy,
  );

  const rawCharDelta = formatSignedCharacterDelta(
    latest.deltaCharacters,
    adminCopy,
  );
  const docDeltaText = combineDeltaAndPct(
    formatDeltaLabel(latest.deltaDocuments),
    previous
      ? formatPercentChange(latest.totalDocuments, previous.totalDocuments)
      : null,
  );
  const chunkDeltaText = combineDeltaAndPct(
    formatDeltaLabel(latest.deltaChunks),
    previous
      ? formatPercentChange(latest.totalChunks, previous.totalChunks)
      : null,
  );
  const charDeltaText = combineDeltaAndPct(
    rawCharDelta === "—" ? null : rawCharDelta,
    previous
      ? formatPercentChange(latest.totalCharacters, previous.totalCharacters)
      : null,
  );

  const metrics = [
    {
      key: "documents",
      label: copy.metrics.documents,
      value: documentValue,
      deltaText: docDeltaText,
      delta: latest.deltaDocuments,
    },
    {
      key: "chunks",
      label: copy.metrics.chunks,
      value: chunkValue,
      deltaText: chunkDeltaText,
      delta: latest.deltaChunks,
    },
    {
      key: "characters",
      label: copy.metrics.characters,
      value: characterPrimaryValue,
      deltaText: charDeltaText,
      delta: latest.deltaCharacters,
    },
  ];

  const ingestionModeLabel = formatIngestionModeLabel(
    latest.ingestionMode,
    adminCopy,
  );

  const primaryMetaItems = [
    {
      label: copy.meta.captured,
      value: latest.capturedAt ? (
        <ClientSideDate value={latest.capturedAt} />
      ) : (
        "—"
      ),
      title: undefined as string | undefined,
    },
    {
      label: copy.meta.ingestionMode,
      value: ingestionModeLabel,
      title: undefined as string | undefined,
    },
    {
      label: copy.meta.embeddingModel,
      value: displayEmbeddingLabel,
      title: embeddingLabel,
    },
  ];

  return (
    <section className="ai-card space-y-4 p-5">
      <CardHeader className="gap-1">
        <div className="flex items-center gap-2">
          <CardTitle icon={<FiDatabase aria-hidden="true" />}>
            {copy.title}
          </CardTitle>
        </div>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        {/* KPI tiles + trend sparkline */}
        <GridPanel className="grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          {metrics.map((metric) => {
            const tone =
              metric.delta === null || metric.delta === undefined
                ? undefined
                : metric.delta > 0
                  ? "success"
                  : "danger";
            const valueNode =
              metric.key === "characters" ? (
                <span>
                  {metric.value}
                  <span className={styles.kpiExactValue}>
                    {characterDetailLabel}
                  </span>
                </span>
              ) : (
                metric.value
              );
            return (
              <DatasetMetricTile
                key={metric.key}
                label={metric.label}
                value={valueNode}
                delta={
                  metric.deltaText
                    ? { text: metric.deltaText, tone: tone ?? "neutral" }
                    : undefined
                }
              />
            );
          })}
          <div className="ai-panel shadow-none rounded-[14px] px-3 py-2 md:col-span-2">
            <div className={styles.trendPanel}>
              <div className={styles.trendHeader}>
                <span className={styles.kpiTileTitle}>{copy.trend.title}</span>
                <span className={styles.kpiHelperText}>
                  {copy.trend.lastCaptures(historyList.length)}
                </span>
              </div>
              {sparklineData ? (
                <>
                  <div className={styles.trendSparklineWrap}>
                    <div className={styles.sparklineYAxis}>
                      <span className={styles.sparklineYLabel}>
                        {numberFormatter.format(sparklineData.max)}
                      </span>
                      <span className={styles.sparklineYLabel}>
                        {numberFormatter.format(sparklineData.min)}
                      </span>
                    </div>
                    <svg
                      className="w-full h-full"
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      role="img"
                      aria-label={copy.trend.sparklineAriaLabel}
                    >
                      <path
                        className="fill-none stroke-[color-mix(in_srgb,var(--ai-accent)_90%,transparent)] stroke-2"
                        d={sparklineData.path}
                      />
                    </svg>
                  </div>
                  <div className={styles.trendSummary}>
                    <span className={styles.kpiMetricLabel}>
                      {copy.trend.range(
                        numberFormatter.format(sparklineData.min),
                        numberFormatter.format(sparklineData.max),
                      )}
                    </span>
                    {percentChange ? (
                      <span
                        className={cn(
                          styles.percentChange,
                          isPositiveChange
                            ? styles.percentChangePositive
                            : styles.percentChangeNegative,
                        )}
                      >
                        {copy.trend.vsPrevious(percentChange)}
                      </span>
                    ) : null}
                  </div>
                </>
              ) : (
                <span className="text-xs text-[color:var(--ai-text-muted)]">
                  {copy.trend.needsHistory}
                </span>
              )}
            </div>
          </div>
        </GridPanel>

        {/* Primary metadata tiles */}
        <GridPanel className="grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
          {primaryMetaItems.map((item) => {
            const isZeroValue =
              typeof item.value === "string" && item.value === "—";
            return (
              <div
                key={item.label}
                className={cn(
                  "ai-panel shadow-none rounded-[12px]",
                  styles.metaTile,
                )}
              >
                <dt className={styles.kpiTileTitle}>{item.label}</dt>
                <dd
                  title={item.title}
                  className={cn(
                    styles.kpiMetricValue,
                    item.title && styles.truncate,
                    isZeroValue && styles.kpiMetricValueZero,
                  )}
                >
                  {item.value}
                </dd>
              </div>
            );
          })}
        </GridPanel>

        {/* Secondary metadata row */}
        <dl className={styles.secondaryMetaRow}>
          <div className={styles.secondaryMetaItem}>
            <dt className={styles.kpiTileTitle}>{copy.meta.sourceRun}</dt>
            <dd className={cn(styles.secondaryMetaValue, "font-mono")}>
              <span className={styles.runIdValue}>{latest.runId ?? "—"}</span>
              {latest.runId ? <CopyButton text={latest.runId} /> : null}
            </dd>
          </div>
          <div className={styles.secondaryMetaItem}>
            <dt className={styles.kpiTileTitle}>{copy.meta.schemaVersion}</dt>
            <dd
              className={styles.secondaryMetaValue}
              title={copy.schemaVersionHint}
            >
              {latest.schemaVersion ?? "—"}
            </dd>
          </div>
        </dl>

        {/* Recent snapshots */}
        <section className="ai-panel mt-2 space-y-3 shadow-none rounded-[14px] px-5 py-4">
          <header className="flex flex-col gap-1 mb-3">
            <HeadingWithIcon
              as="h3"
              icon={<FiClock aria-hidden="true" />}
              className="ai-label-emphasis text-base"
            >
              {recentCopy.title}{" "}
              <span className="ml-1.5 text-sm text-[color:var(--ai-text-muted)]">
                ({historyList.length})
              </span>
            </HeadingWithIcon>
            <p className="m-0 text-sm text-[color:var(--ai-text-muted)]">
              {recentCopy.comparing(historyList.length)}
            </p>
          </header>
          <ul className="list-none p-0 m-0">
            {historyList.map((entry, index) => {
              const snapshotSummary = formatSnapshotRowSummary(
                entry,
                adminCopy,
              );
              const rowEmbeddingLabel = formatEmbeddingSpaceLabel(
                entry.embeddingSpaceId,
                adminCopy,
              );
              const rowTitle = formatSnapshotRowTitle(
                entry,
                rowEmbeddingLabel,
                adminCopy,
              );
              const deltaParts: Array<{ text: string; positive: boolean }> = [];
              const docLabel = formatDeltaLabel(entry.deltaDocuments);
              if (docLabel) {
                deltaParts.push({
                  text: recentCopy.docsDelta(docLabel),
                  positive: (entry.deltaDocuments ?? 0) > 0,
                });
              }
              const chunkLabel = formatDeltaLabel(entry.deltaChunks);
              if (chunkLabel) {
                deltaParts.push({
                  text: recentCopy.chunksDelta(chunkLabel),
                  positive: (entry.deltaChunks ?? 0) > 0,
                });
              }
              const hasChange =
                (entry.deltaDocuments ?? 0) !== 0 ||
                (entry.deltaChunks ?? 0) !== 0;
              const chipClass = cn(
                "text-[color:var(--ai-text-muted)] border-[color:var(--ai-role-border-muted)] bg-[color:var(--ai-role-surface-0)] px-2 py-0.5 rounded-full",
                styles.snapshotChip,
                index === 0
                  ? "border-[color:var(--ai-accent-strong)] text-[color:var(--ai-accent-strong)] bg-[color:var(--ai-role-surface-1)]"
                  : "",
              );
              const isSelected = selectedSnapshotId === entry.id;
              const handleSelect = () => {
                onSelectSnapshot?.(entry);
              };
              const ariaLabel = recentCopy.rowAriaLabel(
                entry.capturedAt,
                snapshotSummary,
              );
              return (
                <li key={entry.id} className={styles.recentRow}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={ariaLabel}
                    title={rowTitle}
                    className={cn(
                      styles.recentRowButton,
                      isSelected && styles.recentRowSelected,
                    )}
                    onClick={handleSelect}
                  >
                    <div className={styles.snapshotRowPrimary}>
                      <span className="font-semibold text-[color:var(--ai-text-strong)]">
                        {entry.capturedAt ? (
                          <ClientSideDate value={entry.capturedAt} />
                        ) : (
                          "—"
                        )}
                      </span>
                      <span className={styles.snapshotRowSummary}>
                        <span>{snapshotSummary}</span>
                        {hasChange ? (
                          deltaParts.map((part) => (
                            <span
                              key={part.text}
                              style={{
                                color: part.positive
                                  ? "var(--ai-success)"
                                  : "var(--ai-error)",
                              }}
                            >
                              {part.text}
                            </span>
                          ))
                        ) : (
                          <span className={styles.noChangeBadge}>
                            {recentCopy.noChange}
                          </span>
                        )}
                      </span>
                      <span className={chipClass}>
                        {index === 0 ? recentCopy.latest : `#${index + 1}`}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </CardContent>
    </section>
  );
}

export {
  formatCharacterDeltaTitleValue,
  formatDeltaOrDash,
  formatDeltaTitleValue,
  formatEmbeddingDisplayLabel,
  formatSignedCharacterDelta,
};
