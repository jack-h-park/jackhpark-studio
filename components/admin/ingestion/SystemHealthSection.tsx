import type { JSX, ReactNode } from "react";
import { FiCpu } from "@react-icons/all-files/fi/FiCpu";

import type { SystemHealthOverview } from "@/lib/admin/ingestion-types";
import { FaultCountValue } from "@/components/admin/states/FaultCountValue";
import {
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ClientSideDate } from "@/components/ui/client-side-date";
import {
  DashboardStatTile,
  type DashboardStatTileProps,
} from "@/components/ui/dashboard-stat-tile";
import { GridPanel } from "@/components/ui/grid-panel";
import { StatusPill } from "@/components/ui/status-pill";
import { EMPTY_VALUE, formatDuration } from "@/lib/admin/format";
import {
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
  isValueMuted,
  valueClassName,
  delta,
}: SystemHealthStatTileProps): JSX.Element {
  return (
    <DashboardStatTile
      label={label}
      value={value}
      className={styles.kpiTile}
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

  // Run IDs and timestamps used to live only in tooltips; a tooltip may add
  // detail but is never the only place a fact is (guidelines § 4).
  const runFacts: { label: string; value: ReactNode; mono?: boolean }[] = [
    { label: "Last run ID", value: health.runId ?? EMPTY_VALUE, mono: true },
    { label: "Started", value: <ClientSideDate value={health.startedAt} /> },
    { label: "Updated", value: <ClientSideDate value={runTimestamp} /> },
    {
      label: "Snapshot captured",
      value: <ClientSideDate value={health.snapshotCapturedAt} />,
    },
    {
      label: "Last failure run ID",
      value: health.lastFailureRunId ?? EMPTY_VALUE,
      mono: true,
    },
    {
      label: "Last failure at",
      value: <ClientSideDate value={lastFailureTimestamp} />,
    },
  ];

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
      valueClassName: styles.kpiValuePillWrap,
      delta: describeRunFreshness(health.freshness),
    },
    {
      key: "duration",
      label: "Duration",
      value: formatDuration(health.durationMs),
    },
    {
      key: "errors",
      label: "Errors",
      value: <FaultCountValue display={errorsDisplay} />,
      isValueMuted: errorsDisplay.state === "missing",
    },
    {
      key: "skipped",
      label: "Docs Skipped",
      value: skippedDocsValue,
      isValueMuted: skippedDocsValue === MISSING_VALUE,
    },
  ];

  const secondaryKpis = [
    {
      key: "queueDepth",
      label: "Queue Depth",
      value: queueDepthValue,
      isValueMuted: queueDepthValue === MISSING_VALUE,
    },
    {
      key: "pendingRuns",
      label: "Pending Runs",
      value: pendingRunsValue,
      isValueMuted: pendingRunsValue === MISSING_VALUE,
    },
    {
      key: "retryCount",
      label: "Retry Count",
      value: retryCountValue,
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
        </div>
        <CardDescription>
          Errors and skipped documents come from the latest run; queue figures
          were captured with the latest snapshot.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        <GridPanel className={styles.kpiGrid}>
          {coreKpis.map((tile) => (
            <SystemHealthStatTile
              key={tile.key}
              label={tile.label}
              value={tile.value}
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
                isValueMuted={tile.isValueMuted}
                valueClassName={tile.valueClassName}
              />
            ))}
          </GridPanel>
        </div>
        <dl className={styles.runFacts}>
          {runFacts.map((fact) => (
            <div key={fact.label} className={styles.runFact}>
              <dt className={styles.queueStateSectionLabel}>{fact.label}</dt>
              <dd
                className={
                  fact.mono
                    ? `${styles.runFactValue} ${styles.runFactMono}`
                    : styles.runFactValue
                }
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </section>
  );
}
