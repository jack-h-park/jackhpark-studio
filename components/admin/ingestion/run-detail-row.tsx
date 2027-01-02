import type { JSX } from "react";

import type { RunRecord } from "@/lib/admin/ingestion-runs";
import { Button } from "@/components/ui/button";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { cn } from "@/components/ui/utils";
import { formatCharacterCount } from "@/lib/admin/format";
import { numberFormatter } from "@/lib/admin/ingestion-formatters";
import {
  getEmbeddingSpaceIdFromMetadata,
  getStringMetadata,
} from "@/lib/admin/ingestion-metadata";
import { getEmbeddingSpaceOption } from "@/lib/admin/recent-runs-filters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import recentStyles from "./RecentRunsPanel.module.css";

type DetailStatLine = {
  label: string;
  value: number | null | undefined;
  format?: (value: number) => string;
};

function renderDetailStatField(label: string, stats: DetailStatLine[]) {
  return (
    <div className={recentStyles.detailField} key={label}>
      <span className={recentStyles.detailsLabel}>{label}</span>
      <div className={recentStyles.detailStatsList}>
        {stats.map((stat) => (
          <div
            key={`${label}-${stat.label}`}
            className={recentStyles.detailStatLine}
          >
            <span className={recentStyles.detailStatLabelInline}>
              {stat.label}
            </span>
            <span className={recentStyles.detailStatValueInline}>
              {stat.format
                ? stat.format(stat.value ?? 0)
                : numberFormatter.format(stat.value ?? 0)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export type RunDetailRowProps = {
  run: RunRecord;
  pageUrl: string | null;
  isDeleting: boolean;
  onDelete: () => void;
};

export function RunDetailRow({
  run,
  pageUrl,
  isDeleting,
  onDelete,
}: RunDetailRowProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.runDetail;
  const tableActions = adminCopy.ingestion.recentRuns.table.actions;
  const formatCharacters = (value: number) =>
    formatCharacterCount(value, adminCopy);
  const pageId = getStringMetadata(run.metadata, "pageId");
  const rootPageId = getStringMetadata(run.metadata, "rootPageId");
  const notes = getStringMetadata(run.metadata, "notes");
  const note = getStringMetadata(run.metadata, "note");
  const issue = getStringMetadata(run.metadata, "issue");
  const finishedAt = run.ended_at;
  const detailSections: JSX.Element[] = [];

  if (pageId) {
    detailSections.push(
      <div className={recentStyles.detailField} key="page-id">
        <span className={recentStyles.detailsLabel}>{copy.pageId}</span>
        <span
          className={cn(
            recentStyles.detailsValue,
            recentStyles.detailsValueMono,
          )}
        >
          {pageId}
        </span>
      </div>,
    );
  }

  if (rootPageId) {
    detailSections.push(
      <div className={recentStyles.detailField} key="root-page-id">
        <span className={recentStyles.detailsLabel}>{copy.rootPageId}</span>
        <span
          className={cn(
            recentStyles.detailsValue,
            recentStyles.detailsValueMono,
          )}
        >
          {rootPageId}
        </span>
      </div>,
    );
  }

  const embeddingSpaceId = getEmbeddingSpaceIdFromMetadata(run.metadata);
  if (embeddingSpaceId) {
    detailSections.push(
      <div className={recentStyles.detailField} key="embedding">
        <span className={recentStyles.detailsLabel}>{copy.embedding}</span>
        <span className={recentStyles.detailsValue}>
          {getEmbeddingSpaceOption(embeddingSpaceId)?.label ?? embeddingSpaceId}
        </span>
      </div>,
    );
  }

  if (pageUrl) {
    detailSections.push(
      <div className={recentStyles.detailField} key="page-link">
        <span className={recentStyles.detailsLabel}>{copy.pageLink}</span>
        <a
          href={pageUrl}
          target="_blank"
          rel="noreferrer"
          title={pageUrl}
          className={recentStyles.detailsLink}
        >
          {pageUrl}
        </a>
      </div>,
    );
  }

  if (finishedAt) {
    detailSections.push(
      <div className={recentStyles.detailField} key="finished">
        <span className={recentStyles.detailsLabel}>{copy.finished}</span>
        <span className={recentStyles.detailsValue}>
          <ClientSideDate value={finishedAt} />
        </span>
      </div>,
    );
  }

  const chunkStats: DetailStatLine[] = [
    { label: copy.added, value: run.chunks_added ?? 0 },
    { label: copy.updated, value: run.chunks_updated ?? 0 },
  ];
  detailSections.push(renderDetailStatField(copy.chunks, chunkStats));

  const docStats: DetailStatLine[] = [
    { label: copy.added, value: run.documents_added ?? 0 },
    { label: copy.updated, value: run.documents_updated ?? 0 },
    { label: copy.skipped, value: run.documents_skipped ?? 0 },
  ];
  detailSections.push(renderDetailStatField(copy.documents, docStats));

  const dataStats: DetailStatLine[] = [
    {
      label: copy.added,
      value: run.characters_added ?? 0,
      format: formatCharacters,
    },
    {
      label: copy.updated,
      value: run.characters_updated ?? 0,
      format: formatCharacters,
    },
  ];
  detailSections.push(renderDetailStatField(copy.data, dataStats));

  const detailNotes =
    notes || note || issue ? (
      <div className={recentStyles.detailNotes} key="notes">
        <span className={recentStyles.detailsLabel}>{copy.notes}</span>
        <div className={recentStyles.detailNotesContent}>
          {notes && <p>{notes}</p>}
          {note && note !== notes && <p>{note}</p>}
          {issue && (
            <p>
              <span className="font-semibold">{copy.issue}</span> {issue}
            </p>
          )}
        </div>
      </div>
    ) : null;

  return (
    <div className={recentStyles.detailsPanel}>
      {detailSections}
      {detailNotes}
      <div className={recentStyles.detailNotes}>
        <Button
          variant="outline"
          size="sm"
          onClick={onDelete}
          disabled={isDeleting}
          className={recentStyles.deleteButton}
        >
          {isDeleting ? tableActions.deleting : tableActions.delete}
        </Button>
      </div>
    </div>
  );
}
