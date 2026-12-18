import type { JSX } from "react";
import { FiAlertTriangle } from "@react-icons/all-files/fi/FiAlertTriangle";
import { FiBarChart2 } from "@react-icons/all-files/fi/FiBarChart2";

import type { ManualIngestionHookState } from "@/hooks/useManualIngestion";
import type { Tone } from "@/lib/tone";
import { CardTitle } from "@/components/ui/card";
import { DashboardStatTile } from "@/components/ui/dashboard-stat-tile";
import { cn } from "@/components/ui/utils";
import { formatCharacterSize } from "@/lib/admin/format";
import { numberFormatter } from "@/lib/admin/ingestion-formatters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import manualStyles from "./ManualIngestionPanel.module.css";

type RunSummaryStatTileProps = {
  label: React.ReactNode;
  value: React.ReactNode;
  numericValue?: number;
  className?: string;
  delta?: {
    text: string;
    tone?: Tone;
  };
  sectionHint?: string;
};

function RunSummaryStatTile({
  label,
  value,
  numericValue,
  className,
  delta,
  sectionHint,
}: RunSummaryStatTileProps): JSX.Element {
  const isZeroValue = typeof numericValue === "number" && numericValue === 0;
  return (
    <DashboardStatTile
      label={label}
      value={value}
      delta={delta}
      className={cn(
        manualStyles.runSummaryStatTile,
        className,
        isZeroValue && manualStyles.metricCardZero,
      )}
      valueTone={isZeroValue ? "muted" : "strong"}
      sectionHint={sectionHint}
    />
  );
}

export type ManualRunSummaryProps = {
  stats: NonNullable<ManualIngestionHookState["stats"]>;
};

export function ManualRunSummary({
  stats,
}: ManualRunSummaryProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.manualRunSummary;
  const formatMetricValue = (value: number) => (
    <span className={manualStyles.tabularNums}>
      {numberFormatter.format(value)}
    </span>
  );
  const runSummaryHeaderSuffix: React.ReactNode | null =
    stats.errorCount > 0 ? (
      <>
        {formatMetricValue(stats.errorCount)} {copy.header.errors}
      </>
    ) : stats.documentsAdded + stats.documentsUpdated > 0 ? (
      <>
        {formatMetricValue(stats.documentsAdded)} {copy.header.added}{" "}
        {formatMetricValue(stats.documentsUpdated)} {copy.header.updated}{" "}
        {formatMetricValue(stats.documentsSkipped)} {copy.header.skipped}
      </>
    ) : (
      copy.header.noChanges
    );

  return (
    <section
      className={cn("ai-panel mt-8 space-y-3", manualStyles.runSummaryPanel)}
    >
      <div>
        <CardTitle icon={<FiBarChart2 aria-hidden="true" />}>
          {copy.title}
        </CardTitle>
      </div>
      <p
        className={cn(
          "text-sm text-[color:var(--ai-text-muted)]",
          manualStyles.runSummaryHeader,
        )}
      >
        {stats.errorCount > 0 ? (
          copy.header.failed(stats.errorCount)
        ) : (
          <>
            {copy.header.processed}{" "}
            {formatMetricValue(stats.documentsProcessed)}{" "}
            {copy.header.documents}{" "}
          </>
        )}
        {stats.errorCount > 0 ? null : runSummaryHeaderSuffix}
      </p>
      {/* Verification: header for zero/mixed/error states; zero cards quiet; errors weight >0. */}
      <div className={manualStyles.runSummaryGroups}>
        <div className={manualStyles.runSummaryGroup}>
          <p className={manualStyles.runSummaryGroupLabel}>
            {copy.groups.documentOutcome}
          </p>
          <div className={manualStyles.runSummaryGrid}>
            <RunSummaryStatTile
              label={copy.tiles.documentsProcessed}
              value={formatMetricValue(stats.documentsProcessed)}
              numericValue={stats.documentsProcessed}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.documentsUpdated}
              value={formatMetricValue(stats.documentsUpdated)}
              numericValue={stats.documentsUpdated}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.documentsAdded}
              value={formatMetricValue(stats.documentsAdded)}
              numericValue={stats.documentsAdded}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.documentsSkipped}
              value={formatMetricValue(stats.documentsSkipped)}
              numericValue={stats.documentsSkipped}
              sectionHint={copy.title}
            />
          </div>
        </div>
        <div className={manualStyles.runSummaryGroup}>
          <p className={manualStyles.runSummaryGroupLabel}>
            {copy.groups.indexImpact}
          </p>
          <div className={manualStyles.runSummaryGrid}>
            <RunSummaryStatTile
              label={copy.tiles.chunksAdded}
              value={formatMetricValue(stats.chunksAdded)}
              numericValue={stats.chunksAdded}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.chunksUpdated}
              value={formatMetricValue(stats.chunksUpdated)}
              numericValue={stats.chunksUpdated}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.contentAdded}
              value={formatCharacterSize(stats.charactersAdded, adminCopy)}
              numericValue={stats.charactersAdded}
              sectionHint={copy.title}
            />
            <RunSummaryStatTile
              label={copy.tiles.contentUpdated}
              value={formatCharacterSize(stats.charactersUpdated, adminCopy)}
              numericValue={stats.charactersUpdated}
              sectionHint={copy.title}
            />
          </div>
        </div>
        <div className={manualStyles.runSummaryGroup}>
          <p className={manualStyles.runSummaryGroupLabel}>
            {copy.groups.health}
          </p>
          {stats.errorCount > 0 ? (
            <div
              className={cn(
                manualStyles.runSummaryGrid,
                manualStyles.healthGrid,
              )}
            >
              <RunSummaryStatTile
                label={
                  <span className="flex items-center gap-1">
                    <FiAlertTriangle
                      aria-hidden="true"
                      className="h-4 w-4 text-[color:var(--ai-warning)]"
                    />
                    <span>{copy.tiles.errors}</span>
                  </span>
                }
                value={formatMetricValue(stats.errorCount)}
                numericValue={stats.errorCount}
                sectionHint={copy.title}
              />
            </div>
          ) : (
            <div className={manualStyles.healthEmptyState}>
              <span className="ai-meta-text text-[color:var(--ai-text-muted)]">
                {copy.noErrors}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
