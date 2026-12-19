"use client";

import { useMemo, useState } from "react";

import type { DatasetSnapshotOverview } from "@/lib/admin/ingestion-types";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { cn } from "@/components/ui/utils";
import { formatCharacterCount } from "@/lib/admin/format";
import {
  formatIngestionModeLabel,
  formatKpiValue,
} from "@/lib/admin/ingestion-formatters";
import { formatEmbeddingSpaceLabel } from "@/lib/admin/recent-runs-filters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";
import previewStyles from "@/pages/admin/ingestion-preview.module.css";

import {
  DatasetSnapshotSection,
  formatCharacterDeltaTitleValue,
  formatDeltaOrDash,
  formatDeltaTitleValue,
  formatEmbeddingDisplayLabel,
  formatSignedCharacterDelta,
  type SnapshotEntry,
} from "./DatasetSnapshotSection";

type SnapshotPreviewPanelProps = {
  overview: DatasetSnapshotOverview;
};

function DeltaGrid({ snapshot }: { snapshot: SnapshotEntry }) {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.snapshotPreview;
  const deltaItems = [
    { label: copy.deltas.docs, key: "deltaDocuments" as const },
    { label: copy.deltas.chunks, key: "deltaChunks" as const },
    { label: copy.deltas.characters, key: "deltaCharacters" as const },
  ];
  return (
    <div className={previewStyles.previewDeltaGrid}>
      {deltaItems.map((item) => {
        const rawValue = snapshot[item.key];
        const display =
          item.key === "deltaCharacters"
            ? formatSignedCharacterDelta(rawValue, adminCopy)
            : formatDeltaOrDash(rawValue);
        const title =
          item.key === "deltaCharacters"
            ? formatCharacterDeltaTitleValue(rawValue, adminCopy)
            : formatDeltaTitleValue(rawValue);
        return (
          <div key={item.label} className={previewStyles.previewDeltaItem}>
            <span className={previewStyles.previewDeltaLabel}>
              {item.label}
            </span>
            <span
              className={previewStyles.previewDeltaValue}
              title={copy.deltaTitle(item.label, title)}
            >
              {display}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function SnapshotPreviewHeader({
  snapshot,
}: {
  snapshot: SnapshotEntry | null;
}) {
  const copy = useAdminCopy().ingestion.snapshotPreview;
  return (
    <div className={previewStyles.previewHeader}>
      <p className={previewStyles.previewHeaderTitle}>{copy.title}</p>
      {snapshot ? (
        <>
          <p className={previewStyles.previewHeaderHelper}>
            {copy.selectedFrom}
          </p>
          <p className={previewStyles.previewHeaderSubtitle}>
            {snapshot.capturedAt ? (
              <ClientSideDate value={snapshot.capturedAt} />
            ) : (
              copy.noTimestamp
            )}
          </p>
        </>
      ) : (
        <p className={previewStyles.previewHeaderSubtitle}>
          {copy.selectPrompt}
        </p>
      )}
    </div>
  );
}

function SnapshotDetails({ snapshot }: { snapshot: SnapshotEntry }) {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.snapshotPreview;
  const docs = formatKpiValue(snapshot.totalDocuments);
  const chunks = formatKpiValue(snapshot.totalChunks);
  const characterCountLabel = formatCharacterCount(
    snapshot.totalCharacters,
    adminCopy,
  );
  const rawEmbeddingLabel =
    snapshot.embeddingLabel ??
    formatEmbeddingSpaceLabel(snapshot.embeddingSpaceId, adminCopy);
  const embeddingLabel = formatEmbeddingDisplayLabel(
    rawEmbeddingLabel,
    adminCopy,
  );
  const runLabel = snapshot.runId ?? "—";

  return (
    <>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.docs}
        </span>
        <span className={previewStyles.previewFieldValue}>{docs}</span>
      </div>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.chunks}
        </span>
        <span className={previewStyles.previewFieldValue}>{chunks}</span>
      </div>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.characters}
        </span>
        <span className={previewStyles.previewFieldValue}>
          {characterCountLabel}
        </span>
      </div>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.embeddingModel}
        </span>
        <span
          className={previewStyles.previewFieldValue}
          title={rawEmbeddingLabel}
        >
          {embeddingLabel}
        </span>
      </div>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.ingestionMode}
        </span>
        <span className={previewStyles.previewFieldValue}>
          {formatIngestionModeLabel(snapshot.ingestionMode, adminCopy)}
        </span>
      </div>
      <div className={previewStyles.previewField}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.schemaVersion}
        </span>
        <span
          className={previewStyles.previewFieldValue}
          title={adminCopy.ingestion.datasetSnapshot.schemaVersionHint}
        >
          {snapshot.schemaVersion ?? "—"}
        </span>
      </div>
      <DeltaGrid snapshot={snapshot} />
      <div className={previewStyles.previewRelatedRun}>
        <span className={previewStyles.previewFieldLabel}>
          {copy.fields.relatedRun}
        </span>
        <div className={previewStyles.previewRelatedRunRow}>
          <span
            className={cn(
              previewStyles.previewFieldValue,
              "break-all font-mono",
            )}
          >
            {runLabel}
          </span>
          {snapshot.runId ? (
            <a
              className={previewStyles.previewRelatedRunLink}
              href="#recent-runs"
            >
              {copy.viewInRecentRuns}
            </a>
          ) : null}
        </div>
      </div>
    </>
  );
}

export function SnapshotPreviewPanel({ overview }: SnapshotPreviewPanelProps) {
  const copy = useAdminCopy().ingestion.snapshotPreview;
  const [selectedSnapshot, setSelectedSnapshot] =
    useState<SnapshotEntry | null>(null);

  const selectedId = selectedSnapshot?.id ?? null;

  const previewBody = useMemo(() => {
    if (!selectedSnapshot) {
      return (
        <div className={previewStyles.previewEmptyState}>
          <p className={previewStyles.previewEmptyTitle}>{copy.title}</p>
          <p className={previewStyles.previewEmptyHint}>{copy.selectPrompt}</p>
        </div>
      );
    }
    return (
      <div className={previewStyles.previewContent}>
        <SnapshotPreviewHeader snapshot={selectedSnapshot} />
        <SnapshotDetails snapshot={selectedSnapshot} />
      </div>
    );
  }, [copy, selectedSnapshot]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
      <DatasetSnapshotSection
        overview={overview}
        selectedSnapshotId={selectedId}
        onSelectSnapshot={setSelectedSnapshot}
      />
      <div className={previewStyles.previewPanel}>{previewBody}</div>
    </div>
  );
}
