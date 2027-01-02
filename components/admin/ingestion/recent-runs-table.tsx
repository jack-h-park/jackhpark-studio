import { FiChevronDown } from "@react-icons/all-files/fi/FiChevronDown";
import { FiLayers } from "@react-icons/all-files/fi/FiLayers";
import { type JSX, useCallback, useMemo } from "react";

import type { RunRecord, RunStatus } from "@/lib/admin/ingestion-runs";
import { RunDetailRow } from "@/components/admin/ingestion/run-detail-row";
import { Button } from "@/components/ui/button";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ErrorLogSummary } from "@/components/ui/error-log-summary";
import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/components/ui/utils";
import { formatCount, formatDuration } from "@/lib/admin/format";
import {
  numberFormatter,
  runStatusToneMap,
} from "@/lib/admin/ingestion-formatters";
import { getStatusLabel } from "@/lib/admin/recent-runs-filters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import recentStyles from "./RecentRunsPanel.module.css";

export type RecentRunsTableProps = {
  runs: RunRecord[];
  isLoading: boolean;
  error: string | null;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasFiltersApplied: boolean;
  activeFilterCount: number;
  expandedRunIds: Set<string>;
  deletingRunIds: Record<string, boolean>;
  resolvePageUrl: (run: RunRecord) => string | null;
  onToggleRunDetails: (runId: string) => void;
  onDeleteRun: (run: RunRecord) => void;
  onPageChange: (nextPage: number) => void;
  onResetFilters: () => void;
};

export function RecentRunsTable({
  runs,
  isLoading,
  error,
  page,
  pageSize,
  totalCount,
  totalPages,
  hasFiltersApplied,
  activeFilterCount,
  expandedRunIds,
  deletingRunIds,
  resolvePageUrl,
  onToggleRunDetails,
  onDeleteRun,
  onPageChange,
  onResetFilters,
}: RecentRunsTableProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.recentRuns.table;
  const ingestionTypeCopy = adminCopy.ingestion.syncStrategy.ingestionType;
  const totalPagesSafe = Math.max(totalPages, 1);
  const startIndex = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endIndex = totalCount === 0 ? 0 : Math.min(page * pageSize, totalCount);
  const summaryText = error
    ? copy.summary.notLoaded
    : totalCount === 0
      ? copy.summary.empty
      : copy.summary.showing(
          numberFormatter.format(startIndex),
          numberFormatter.format(endIndex),
          numberFormatter.format(totalCount),
          totalCount,
        );

  const renderOutcome = useCallback(
    (run: RunRecord) => {
      const errorCount = run.error_count ?? 0;
      const logs = run.error_logs ?? [];
      const isFullySkipped =
        run.status === "success" &&
        (run.documents_processed ?? 0) > 0 &&
        run.documents_processed === run.documents_skipped &&
        (run.chunks_added ?? 0) === 0 &&
        (run.chunks_updated ?? 0) === 0;
      const displayStatus = isFullySkipped ? "skipped" : run.status;
      const displayStatusLabel = isFullySkipped
        ? copy.noChanges
        : getStatusLabel(run.status, adminCopy);
      const statusTone =
        runStatusToneMap[(displayStatus ?? "unknown") as RunStatus | "unknown"];
      const typeTone = run.ingestion_type === "full" ? "info" : "warning";
      const typeLabel =
        run.ingestion_type === "full"
          ? ingestionTypeCopy.full
          : ingestionTypeCopy.partial;

      return (
        <div className={recentStyles.outcomeCell}>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill
              tone={statusTone}
              className={
                displayStatus === "completed_with_errors"
                  ? "ai-status-pill--block"
                  : undefined
              }
            >
              {displayStatusLabel}
            </StatusPill>
            <StatusPill tone={typeTone}>{typeLabel}</StatusPill>
            <ErrorLogSummary
              errorCount={errorCount}
              logs={logs}
              runId={run.id}
            />
          </div>
        </div>
      );
    },
    [adminCopy, copy, ingestionTypeCopy],
  );

  const describeChanges = useCallback(
    (run: RunRecord) => {
      const part = (added: number, updated: number) =>
        [
          added > 0 ? `+${numberFormatter.format(added)}` : null,
          updated > 0 ? `~${numberFormatter.format(updated)}` : null,
        ]
          .filter(Boolean)
          .join(" ");
      const docs = part(run.documents_added ?? 0, run.documents_updated ?? 0);
      const chunks = part(run.chunks_added ?? 0, run.chunks_updated ?? 0);
      const skipped = run.documents_skipped ?? 0;
      return [
        docs ? copy.changes.docs(docs) : null,
        chunks ? copy.changes.chunks(chunks) : null,
        docs || chunks ? null : copy.changes.none,
        skipped > 0
          ? copy.changes.skipped(numberFormatter.format(skipped))
          : null,
      ]
        .filter(Boolean)
        .join(" · ");
    },
    [copy],
  );

  const renderDetailToggle = useCallback(
    (run: RunRecord) => {
      const isExpanded = expandedRunIds.has(run.id);
      return (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onToggleRunDetails(run.id)}
          aria-expanded={isExpanded}
          aria-label={
            isExpanded ? copy.actions.hideDetails : copy.actions.showDetails
          }
          className={recentStyles.detailToggle}
        >
          <FiChevronDown
            aria-hidden="true"
            className={cn(
              "h-4 w-4 transition-transform duration-150",
              isExpanded && "rotate-180",
            )}
          />
        </Button>
      );
    },
    [copy, expandedRunIds, onToggleRunDetails],
  );

  const columns = useMemo<DataTableColumn<RunRecord>[]>(
    () => [
      {
        header: copy.columns.started,
        render: (run) => <ClientSideDate value={run.started_at} />,
        variant: "muted",
        size: "xs",
        width: "124px",
      },
      {
        header: copy.columns.outcome,
        render: renderOutcome,
        variant: "primary",
        size: "sm",
        width: "180px",
      },
      {
        header: copy.columns.changes,
        render: describeChanges,
        variant: "muted",
        size: "xs",
        className: recentStyles.numericColumn,
      },
      {
        header: copy.columns.duration,
        render: (run) => formatDuration(run.duration_ms, adminCopy),
        align: "right",
        variant: "numeric",
        size: "xs",
        width: "112px",
      },
      {
        header: <span className="sr-only">{copy.columns.actions}</span>,
        render: renderDetailToggle,
        align: "right",
        width: "64px",
      },
    ],
    [adminCopy, copy, describeChanges, renderDetailToggle, renderOutcome],
  );

  const renderRunDetails = useCallback(
    (run: RunRecord) => {
      if (!expandedRunIds.has(run.id)) {
        return null;
      }
      return (
        <RunDetailRow
          run={run}
          pageUrl={resolvePageUrl(run)}
          isDeleting={deletingRunIds[run.id] === true}
          onDelete={() => onDeleteRun(run)}
        />
      );
    },
    [deletingRunIds, expandedRunIds, onDeleteRun, resolvePageUrl],
  );

  return (
    <div className={recentStyles.tableShell}>
      <div className={recentStyles.tableXScroll}>
        <div className={recentStyles.tableYScroll}>
          <DataTable
            columns={columns}
            data={runs}
            className={recentStyles.dataTable}
            emptyMessage={
              error ? (
                <p className="ai-meta-text">{copy.unknownHistory}</p>
              ) : (
                <div className={recentStyles.emptyState}>
                  <span className={recentStyles.emptyStateIcon}>
                    <FiLayers aria-hidden="true" />
                  </span>
                  <p className="font-semibold">{copy.noMatches}</p>
                  {hasFiltersApplied ? (
                    <button
                      type="button"
                      className="ai-button ai-button-ghost ai-button-size-sm"
                      onClick={onResetFilters}
                    >
                      {copy.clearFilters(activeFilterCount)}
                    </button>
                  ) : (
                    <p className="ai-meta-text">{copy.noRunsRecorded}</p>
                  )}
                </div>
              )
            }
            errorMessage={error}
            isLoading={isLoading}
            rowKey={(run) => run.id}
            stickyHeader
            headerClassName={recentStyles.tableHeaderRow}
            rowClassName="ai-selectable ai-selectable--hoverable"
            renderRowDetails={renderRunDetails}
            rowDetailsClassName={recentStyles.detailsRow}
            rowDetailsCellClassName={recentStyles.detailsCell}
            renderCard={(run) => (
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[color:var(--ai-text)]">
                    <ClientSideDate value={run.started_at} />
                  </span>
                  {renderDetailToggle(run)}
                </div>
                {renderOutcome(run)}
                <p className="m-0 text-xs text-[color:var(--ai-text-muted)]">
                  {describeChanges(run)} ·{" "}
                  {formatDuration(run.duration_ms, adminCopy)}
                </p>
              </div>
            )}
          />
        </div>
      </div>
      <div className={recentStyles.tableFooter}>
        <div>
          <span className="ai-meta-text">{summaryText}</span>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.max(page - 1, 1))}
            disabled={page <= 1 || isLoading}
          >
            {copy.previous}
          </Button>
          <span className="ai-meta-text whitespace-nowrap">
            {copy.pageOf(formatCount(page), formatCount(totalPagesSafe))}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(Math.min(page + 1, totalPagesSafe))}
            disabled={page >= totalPagesSafe || isLoading}
          >
            {copy.next}
          </Button>
        </div>
      </div>
    </div>
  );
}
