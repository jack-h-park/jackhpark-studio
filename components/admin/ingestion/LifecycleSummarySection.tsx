import type { JSX } from "react";
import { FiAlertTriangle } from "@react-icons/all-files/fi/FiAlertTriangle";

import type { LifecycleSummary } from "@/lib/admin/ingestion-types";
import { AdminUnavailableNote } from "@/components/admin/states/AdminLoadAlert";
import { FaultCountValue } from "@/components/admin/states/FaultCountValue";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DashboardStatTile } from "@/components/ui/dashboard-stat-tile";
import { GridPanel } from "@/components/ui/grid-panel";
import {
  formatFaultCount,
  formatKpiValue,
} from "@/lib/admin/ingestion-formatters";

type LifecycleSummaryProps = {
  /** Null when the read failed: the counts are unknown, never zero. */
  summary: LifecycleSummary | null;
  recentWindowLabel: string;
};

export function LifecycleSummarySection({
  summary,
  recentWindowLabel,
}: LifecycleSummaryProps): JSX.Element {
  return (
    <section className="ai-card space-y-4 p-5">
      <CardHeader className="gap-1">
        <CardTitle icon={<FiAlertTriangle aria-hidden="true" />}>
          Lifecycle Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        {summary ? (
          <LifecycleTiles
            summary={summary}
            recentWindowLabel={recentWindowLabel}
          />
        ) : (
          <AdminUnavailableNote>
            {`Lifecycle counts couldn't be read, so missing docs, soft deletes and auth errors (${recentWindowLabel}) are unknown.`}
          </AdminUnavailableNote>
        )}
      </CardContent>
    </section>
  );
}

function LifecycleTiles({
  summary,
  recentWindowLabel,
}: {
  summary: LifecycleSummary;
  recentWindowLabel: string;
}): JSX.Element {
  const missing = formatFaultCount(summary.recentMissingCount);
  const auth = formatFaultCount(summary.recentAuthErrorCount);
  const tiles = [
    {
      key: "missing",
      label: `Missing Docs (${recentWindowLabel})`,
      value: <FaultCountValue display={missing} />,
      alertDelta: missing.state === "fault" ? "May need re-sync" : null,
    },
    {
      // Soft deletes are a deliberate lifecycle step, not a fault.
      key: "deleted",
      label: "Soft Deleted",
      value: formatKpiValue(summary.softDeletedCount),
      alertDelta: null,
    },
    {
      key: "auth",
      label: `Auth Errors (${recentWindowLabel})`,
      value: <FaultCountValue display={auth} />,
      alertDelta: auth.state === "fault" ? "Check source permissions" : null,
    },
  ];

  return (
    <GridPanel className="grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
      {tiles.map((tile) => (
        <DashboardStatTile
          key={tile.key}
          label={tile.label}
          value={tile.value}
          delta={
            tile.alertDelta
              ? { text: tile.alertDelta, tone: "error" }
              : undefined
          }
          sectionHint="Lifecycle Summary"
        />
      ))}
    </GridPanel>
  );
}
