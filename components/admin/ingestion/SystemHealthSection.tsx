import type { JSX, ReactNode } from "react";
import { FiCpu } from "@react-icons/all-files/fi/FiCpu";
import { FiInfo } from "@react-icons/all-files/fi/FiInfo";

import type { SystemHealthOverview } from "@/lib/admin/ingestion-types";
import { FaultCountValue } from "@/components/admin/states/FaultCountValue";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ClientSideDate } from "@/components/ui/client-side-date";
import {
  DashboardStatTile,
  type DashboardStatTileProps,
} from "@/components/ui/dashboard-stat-tile";
import { GridPanel } from "@/components/ui/grid-panel";
import { StatusPill } from "@/components/ui/status-pill";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatDuration,
  formatFaultCount,
  formatKpiValue,
  MISSING_VALUE,
  runStatusVariantMap,
} from "@/lib/admin/ingestion-formatters";
import { getStatusLabel } from "@/lib/admin/recent-runs-filters";
import {
  formatAge,
  formatExpectedInterval,
  type RunFreshness,
} from "@/lib/admin/run-freshness";

import styles from "./SystemHealthSection.module.css";

type SystemHealthStatTileProps = {
  label: ReactNode;
  value: ReactNode;
  tooltip?: ReactNode;
  isValueMuted?: boolean;
  valueClassName?: string;
  delta?: DashboardStatTileProps["delta"];
};

/** The age line under Last Run: stale is warning, never danger or success. */
export function describeRunFreshness(
  freshness: RunFreshness,
): NonNullable<DashboardStatTileProps["delta"]> {
  const expected = formatExpectedInterval(freshness.expectedIntervalMs);
  switch (freshness.state) {
    case "unknown":
      return { text: "No result recorded yet", tone: "muted" };
    case "stale":
      return {
        text: `Stale: last result ${formatAge(freshness.ageMs)} ago, runs are expected ${expected}`,
        tone: "warning",
      };
    case "fresh":
      return { text: `${formatAge(freshness.ageMs)} ago`, tone: "muted" };
  }
}

function SystemHealthStatTile({
  label,
  value,
  tooltip,
  isValueMuted,
  valueClassName,
  delta,
}: SystemHealthStatTileProps): JSX.Element {
  const headerAction = tooltip ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--ai-text-muted)] transition-colors hover:text-[color:var(--ai-text-strong)]"
          aria-label="View details"
        >
          <FiInfo className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  ) : null;

  return (
    <DashboardStatTile
      label={label}
      value={value}
      className={styles.kpiTile}
      headerAction={headerAction}
      valueTone={isValueMuted ? "muted" : "strong"}
      valueClassName={valueClassName}
      delta={delta}
      sectionHint="System Health"
    />
  );
}

export function SystemHealthSection({
  health,
}: {
  health: SystemHealthOverview;
}): JSX.Element {
  const statusLabel =
    health.status === "unknown" ? "Unknown" : getStatusLabel(health.status);
  const runTimestamp = health.endedAt ?? health.startedAt;
  const lastFailureTimestamp = health.lastFailureAt;

  const runTooltip =
    health.runId || runTimestamp || health.snapshotCapturedAt ? (
      <div className="space-y-1 text-xs text-[color:var(--ai-text-muted)]">
        {health.runId ? (
          <div className="ai-meta-text">
            Run ID:{" "}
            <code className="font-mono text-xs bg-[color:var(--ai-role-border-subtle)] px-1.5 py-0.5 rounded-md">
              {health.runId}
            </code>
          </div>
        ) : null}
        <div className="ai-meta-text">
          Updated:{" "}
          {runTimestamp ? <ClientSideDate value={runTimestamp} /> : "—"}
        </div>
        {health.snapshotCapturedAt ? (
          <div className="ai-meta-text">
            Snapshot: <ClientSideDate value={health.snapshotCapturedAt} />
          </div>
        ) : null}
      </div>
    ) : undefined;

  const durationTooltip = health.startedAt ? (
    <div className="space-y-1 text-xs text-[color:var(--ai-text-muted)]">
      <span className="ai-meta-text">Started:</span>
      <span className="ai-meta-text">
        <ClientSideDate value={health.startedAt} />
      </span>
    </div>
  ) : undefined;

  const dataQualityTooltip = (
    <span className="text-xs text-[color:var(--ai-text-muted)]">
      Derived from the latest run.
    </span>
  );

  const queueTooltip = (
    <span className="text-xs text-[color:var(--ai-text-muted)]">
      Captured when the snapshot was recorded.
    </span>
  );

  const lastFailureTooltip = health.lastFailureRunId ? (
    <div className="space-y-1 text-xs text-[color:var(--ai-text-muted)]">
      <span className="ai-meta-text">
        Run ID:{" "}
        <code className="font-mono text-xs bg-[color:var(--ai-role-border-subtle)] px-1.5 py-0.5 rounded-md">
          {health.lastFailureRunId}
        </code>
      </span>
      <span className="ai-meta-text">
        At:{" "}
        {lastFailureTimestamp ? (
          <ClientSideDate value={lastFailureTimestamp} />
        ) : (
          "—"
        )}
      </span>
    </div>
  ) : undefined;

  const lastFailureVariant =
    runStatusVariantMap[health.lastFailureStatus ?? "failed"] ?? "muted";
  const lastFailureLabel = health.lastFailureStatus
    ? getStatusLabel(health.lastFailureStatus)
    : "Failed";
  const lastFailureValueClassName = health.lastFailureRunId
    ? styles.kpiValuePillWrap
    : styles.kpiValueFallback;

  const errorsDisplay = formatFaultCount(health.errorCount);
  const skippedDocsValue = formatKpiValue(health.documentsSkipped);
  const queueDepthValue = formatKpiValue(health.queueDepth);
  const pendingRunsValue = formatKpiValue(health.pendingRuns);
  const retryCountValue = formatKpiValue(health.retryCount);

  const isStale = health.freshness.state === "stale";
  const lastRunValue =
    health.status === "unknown" ? (
      <StatusPill hollow>{statusLabel}</StatusPill>
    ) : (
      <>
        <StatusPill variant={runStatusVariantMap[health.status] ?? "muted"}>
          {statusLabel}
        </StatusPill>
        {isStale ? <StatusPill variant="warning">Stale</StatusPill> : null}
      </>
    );

  const coreKpis = [
    {
      key: "lastRun",
      label: "Last Run",
      value: lastRunValue,
      tooltip: runTooltip,
      valueClassName: styles.kpiValuePillWrap,
      delta: describeRunFreshness(health.freshness),
    },
    {
      key: "duration",
      label: "Duration",
      value: formatDuration(health.durationMs),
      tooltip: durationTooltip,
    },
    {
      key: "errors",
      label: "Errors",
      value: <FaultCountValue display={errorsDisplay} />,
      tooltip: dataQualityTooltip,
      isValueMuted: errorsDisplay.state === "missing",
    },
    {
      key: "skipped",
      label: "Docs Skipped",
      value: skippedDocsValue,
      tooltip: dataQualityTooltip,
      isValueMuted: skippedDocsValue === MISSING_VALUE,
    },
  ];

  const secondaryKpis = [
    {
      key: "queueDepth",
      label: "Queue Depth",
      value: queueDepthValue,
      tooltip: queueTooltip,
      isValueMuted: queueDepthValue === MISSING_VALUE,
    },
    {
      key: "pendingRuns",
      label: "Pending Runs",
      value: pendingRunsValue,
      tooltip: queueTooltip,
      isValueMuted: pendingRunsValue === MISSING_VALUE,
    },
    {
      key: "retryCount",
      label: "Retry Count",
      value: retryCountValue,
      tooltip: queueTooltip,
      isValueMuted: retryCountValue === MISSING_VALUE,
    },
    {
      key: "lastFailure",
      label: "Last Failure",
      value: health.lastFailureRunId ? (
        <StatusPill variant={lastFailureVariant}>{lastFailureLabel}</StatusPill>
      ) : (
        <span className="ai-meta-text font-normal italic">
          No failures recorded.
        </span>
      ),
      tooltip: lastFailureTooltip,
      valueClassName: lastFailureValueClassName,
    },
  ];

  return (
    <section className="ai-card space-y-6 p-5">
      <CardHeader className="gap-1">
        <div className="flex items-center gap-2">
          <CardTitle icon={<FiCpu aria-hidden="true" />}>
            System Health
          </CardTitle>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full text-[color:var(--ai-text-muted)] transition-colors hover:text-[color:var(--ai-text-strong)]"
                aria-label="System health overview info"
              >
                <FiInfo className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              Operational signals from the latest ingestion run and queue state.
            </TooltipContent>
          </Tooltip>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        <GridPanel className={styles.kpiGrid}>
          {coreKpis.map((tile) => (
            <SystemHealthStatTile
              key={tile.key}
              label={tile.label}
              value={tile.value}
              tooltip={tile.tooltip}
              isValueMuted={tile.isValueMuted}
              valueClassName={tile.valueClassName}
              delta={tile.delta}
            />
          ))}
        </GridPanel>
        <div className={styles.queueStateSection}>
          <span className={styles.queueStateSectionLabel}>Queue state</span>
          <GridPanel className={styles.kpiGrid}>
            {secondaryKpis.map((tile) => (
              <SystemHealthStatTile
                key={tile.key}
                label={tile.label}
                value={tile.value}
                tooltip={tile.tooltip}
                isValueMuted={tile.isValueMuted}
                valueClassName={tile.valueClassName}
              />
            ))}
          </GridPanel>
        </div>
      </CardContent>
    </section>
  );
}
