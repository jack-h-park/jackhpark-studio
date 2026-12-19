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
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

type LifecycleSummaryProps = {
  /** Null when the read failed: the counts are unknown, never zero. */
  summary: LifecycleSummary | null;
  recentWindowLabel: string;
};

export function LifecycleSummarySection({
  summary,
  recentWindowLabel,
}: LifecycleSummaryProps): JSX.Element {
  const copy = useAdminCopy().ingestion.lifecycleSummary;
  return (
    <section className="ai-card space-y-4 p-5">
      <CardHeader className="gap-1">
        <CardTitle icon={<FiAlertTriangle aria-hidden="true" />}>
          {copy.title}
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
            {copy.unavailable(recentWindowLabel)}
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
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.lifecycleSummary;
  const missing = formatFaultCount(summary.recentMissingCount, adminCopy);
  const auth = formatFaultCount(summary.recentAuthErrorCount, adminCopy);
  const tiles = [
    {
      key: "missing",
      label: copy.tiles.missing(recentWindowLabel),
      value: <FaultCountValue display={missing} />,
      alertDelta: missing.state === "fault" ? copy.alerts.missing : null,
    },
    {
      // Soft deletes are a deliberate lifecycle step, not a fault.
      key: "deleted",
      label: copy.tiles.softDeleted,
      value: formatKpiValue(summary.softDeletedCount),
      alertDelta: null,
    },
    {
      key: "auth",
      label: copy.tiles.authErrors(recentWindowLabel),
      value: <FaultCountValue display={auth} />,
      alertDelta: auth.state === "fault" ? copy.alerts.authErrors : null,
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
              ? { text: tile.alertDelta, tone: "danger" }
              : undefined
          }
          sectionHint="Lifecycle Summary"
        />
      ))}
    </GridPanel>
  );
}
