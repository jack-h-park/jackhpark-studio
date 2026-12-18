import type { JSX, ReactNode } from "react";
import { FiCpu } from "@react-icons/all-files/fi/FiCpu";

import type { SystemHealthOverview } from "@/lib/admin/ingestion-types";
import type { AdminCopy } from "@/lib/ui-copy/admin";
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
  runStatusToneMap,
} from "@/lib/admin/ingestion-formatters";
import { getStatusLabel } from "@/lib/admin/recent-runs-filters";
import {
  formatAge,
  formatExpectedInterval,
  type RunFreshness,
} from "@/lib/admin/run-freshness";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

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
  adminCopy: AdminCopy,
): NonNullable<DashboardStatTileProps["delta"]> {
  const copy = adminCopy.ingestion.systemHealth;
  const expected = formatExpectedInterval(
    freshness.expectedIntervalMs,
    adminCopy,
  );
  switch (freshness.state) {
    case "unknown":
      return { text: copy.lastRunAge.unknown, tone: "neutral" };
    case "stale":
      return {
        text: copy.lastRunAge.stale(
          formatAge(freshness.ageMs, adminCopy),
          expected,
        ),
        tone: "warning",
      };
    case "fresh":
      return {
        text: copy.lastRunAge.fresh(formatAge(freshness.ageMs, adminCopy)),
        tone: "neutral",
      };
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
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.systemHealth;
  const statusLabel =
    health.status === "unknown"
      ? copy.status.unknown
      : getStatusLabel(health.status, adminCopy);
  const runTimestamp = health.endedAt ?? health.startedAt;
  const lastFailureTimestamp = health.lastFailureAt;

  // Run IDs and timestamps used to live only in tooltips; a tooltip may add
  // detail but is never the only place a fact is (guidelines § 4).
  const runFacts: { label: string; value: ReactNode; mono?: boolean }[] = [
    {
      label: copy.facts.lastRunId,
      value: health.runId ?? EMPTY_VALUE,
      mono: true,
    },
    {
      label: copy.facts.started,
      value: <ClientSideDate value={health.startedAt} />,
    },
    {
      label: copy.facts.updated,
      value: <ClientSideDate value={runTimestamp} />,
    },
    {
      label: copy.facts.snapshotCaptured,
      value: <ClientSideDate value={health.snapshotCapturedAt} />,
    },
    {
      label: copy.facts.lastFailureRunId,
      value: health.lastFailureRunId ?? EMPTY_VALUE,
      mono: true,
    },
    {
      label: copy.facts.lastFailureAt,
      value: <ClientSideDate value={lastFailureTimestamp} />,
    },
  ];

  const lastFailureTone =
    runStatusToneMap[health.lastFailureStatus ?? "failed"] ?? "neutral";
  const lastFailureLabel = health.lastFailureStatus
    ? getStatusLabel(health.lastFailureStatus, adminCopy)
    : copy.status.failed;
  const lastFailureValueClassName = health.lastFailureRunId
    ? styles.kpiValuePillWrap
    : styles.kpiValueFallback;

  const errorsDisplay = formatFaultCount(health.errorCount, adminCopy);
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
        <StatusPill tone={runStatusToneMap[health.status] ?? "neutral"}>
          {statusLabel}
        </StatusPill>
        {isStale ? (
          <StatusPill tone="warning">{copy.status.stale}</StatusPill>
        ) : null}
      </>
    );

  const coreKpis = [
    {
      key: "lastRun",
      label: copy.tiles.lastRun,
      value: lastRunValue,
      valueClassName: styles.kpiValuePillWrap,
      delta: describeRunFreshness(health.freshness, adminCopy),
    },
    {
      key: "duration",
      label: copy.tiles.duration,
      value: formatDuration(health.durationMs, adminCopy),
    },
    {
      key: "errors",
      label: copy.tiles.errors,
      value: <FaultCountValue display={errorsDisplay} />,
      isValueMuted: errorsDisplay.state === "missing",
    },
    {
      key: "skipped",
      label: copy.tiles.docsSkipped,
      value: skippedDocsValue,
      isValueMuted: skippedDocsValue === MISSING_VALUE,
    },
  ];

  const secondaryKpis = [
    {
      key: "queueDepth",
      label: copy.tiles.queueDepth,
      value: queueDepthValue,
      isValueMuted: queueDepthValue === MISSING_VALUE,
    },
    {
      key: "pendingRuns",
      label: copy.tiles.pendingRuns,
      value: pendingRunsValue,
      isValueMuted: pendingRunsValue === MISSING_VALUE,
    },
    {
      key: "retryCount",
      label: copy.tiles.retryCount,
      value: retryCountValue,
      isValueMuted: retryCountValue === MISSING_VALUE,
    },
    {
      key: "lastFailure",
      label: copy.tiles.lastFailure,
      value: health.lastFailureRunId ? (
        <StatusPill tone={lastFailureTone}>{lastFailureLabel}</StatusPill>
      ) : (
        <span className="ai-meta-text font-normal italic">
          {copy.noFailures}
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
            {copy.title}
          </CardTitle>
        </div>
        <CardDescription>{copy.description}</CardDescription>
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
          <span className={styles.queueStateSectionLabel}>
            {copy.queueState}
          </span>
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
