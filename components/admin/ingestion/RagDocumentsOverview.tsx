import { FiGrid } from "@react-icons/all-files/fi/FiGrid";
import { type ReactNode, useMemo } from "react";

import type { RagDocumentStats } from "@/lib/admin/rag-documents";
import type { AdminCopy } from "@/lib/ui-copy/admin";
import { AdminUnavailableNote } from "@/components/admin/states/AdminLoadAlert";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GridPanel } from "@/components/ui/grid-panel";
import { LinkButton } from "@/components/ui/link-button";
import { cn } from "@/components/ui/utils";
import { numberFormatter } from "@/lib/admin/ingestion-formatters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import styles from "./RagDocumentsOverview.module.css";

type RagDocumentsOverviewCopy = AdminCopy["ingestion"]["ragDocumentsOverview"];

const docTypeLabels = (
  copy: RagDocumentsOverviewCopy,
): Record<string, string> => ({
  kb_article: copy.docTypes.kbArticle,
  insight_note: copy.docTypes.insightNote,
  project_article: copy.docTypes.projectArticle,
});

type PersonaMetricType = "personal" | "professional" | "hybrid" | "unknown";
type SourceMetricType = "notion" | "url" | "unknown";

const personaMetricSpecs = (copy: RagDocumentsOverviewCopy) =>
  [
    { type: "personal", label: copy.persona.personal },
    { type: "professional", label: copy.persona.professional },
    { type: "hybrid", label: copy.persona.hybrid },
  ] satisfies ReadonlyArray<{
    type: Exclude<PersonaMetricType, "unknown">;
    label: string;
  }>;

const sourceMetricSpecs = (copy: RagDocumentsOverviewCopy) =>
  [
    { type: "notion", label: copy.source.notion },
    { type: "url", label: copy.source.url },
  ] satisfies ReadonlyArray<{
    type: Exclude<SourceMetricType, "unknown">;
    label: string;
  }>;

type RagDocumentsStatTileProps = {
  label: string;
  value: ReactNode;
  valueClassName?: string;
};

function RagDocumentsStatTile({
  label,
  value,
  valueClassName,
}: RagDocumentsStatTileProps) {
  const valueClasses = valueClassName ?? styles.kpiMetricValue;

  return (
    <div className={cn("ai-panel shadow-none rounded-[12px]", styles.kpiTile)}>
      <div className={styles.kpiLabelRow}>
        <p className={styles.kpiTileTitle}>{label}</p>
      </div>
      <div className={styles.kpiValueRow}>
        <div className={valueClasses}>{value}</div>
      </div>
    </div>
  );
}

export function RagDocumentsOverview({
  stats,
  loadFailed = false,
}: {
  stats: RagDocumentStats | null;
  /** True when the read behind `stats` failed (null then means unknown). */
  loadFailed?: boolean;
}) {
  const copy = useAdminCopy().ingestion.ragDocumentsOverview;
  const DOC_TYPE_LABELS = docTypeLabels(copy);
  const docTypeEntries = useMemo(() => {
    if (!stats) {
      return [];
    }

    const entries = Object.entries(stats.byDocType);
    const unknownEntry = entries.find(([type]) => type === "unknown");
    const filtered = entries.filter(([type]) => type !== "unknown");
    const nonZero = filtered
      .filter(([, count]) => count > 0)
      .toSorted(([, aCount], [, bCount]) => bCount - aCount);

    return [...nonZero, ...(unknownEntry ? [unknownEntry] : [])];
  }, [stats]);

  const statTiles = stats
    ? (() => {
        const personaEntries: Array<{
          type: PersonaMetricType;
          label: string;
        }> = [
          ...personaMetricSpecs(copy).filter(
            ({ type }) => stats.personaCounts[type] > 0,
          ),
          ...(stats.personaCounts.unknown > 0
            ? [{ type: "unknown" as const, label: copy.persona.unassigned }]
            : []),
        ];

        const sourceEntries: Array<{ type: SourceMetricType; label: string }> =
          [
            ...sourceMetricSpecs(copy),
            ...(stats.sourceCounts.unknown > 0
              ? [{ type: "unknown" as const, label: copy.source.unknown }]
              : []),
          ];

        return [
          {
            label: copy.tiles.total,
            value: numberFormatter.format(stats.total),
          },
          {
            label: copy.tiles.visibility,
            value: (
              <>
                <div
                  className={styles.miniMetric}
                  title={copy.visibility.publicTitle(stats.publicCount)}
                >
                  <span className={styles.kpiMetricLabel}>
                    {copy.visibility.public}
                  </span>
                  <span
                    className={cn(
                      styles.kpiMetricValue,
                      stats.publicCount === 0 && styles.kpiMetricValueZero,
                    )}
                  >
                    {stats.publicCount === 0
                      ? "—"
                      : numberFormatter.format(stats.publicCount)}
                  </span>
                </div>
                <div
                  className={styles.miniMetric}
                  title={copy.visibility.privateTitle(stats.privateCount)}
                >
                  <span className={styles.kpiMetricLabel}>
                    {copy.visibility.private}
                  </span>
                  <span
                    className={cn(
                      styles.kpiMetricValue,
                      stats.privateCount === 0 && styles.kpiMetricValueZero,
                    )}
                  >
                    {stats.privateCount === 0
                      ? "—"
                      : numberFormatter.format(stats.privateCount)}
                  </span>
                </div>
                {stats.publicCount === 0 && stats.privateCount === 0 && (
                  <span className={styles.kpiHelperText}>
                    {copy.visibility.none}
                  </span>
                )}
              </>
            ),
            valueClassName: styles.miniMetricGrid,
          },
          {
            label: copy.tiles.persona,
            value: (
              <>
                {personaEntries.map(({ type, label }) => {
                  const count = stats.personaCounts[type];
                  const isUnknown = type === "unknown";
                  const title = isUnknown
                    ? copy.persona.unassignedTitle
                    : undefined;
                  return (
                    <div key={type} className={styles.miniMetric} title={title}>
                      <span className={styles.kpiMetricLabel}>{label}</span>
                      <span
                        className={cn(
                          styles.kpiMetricValue,
                          isUnknown && styles.kpiMetricValueSecondary,
                        )}
                      >
                        {numberFormatter.format(count)}
                      </span>
                    </div>
                  );
                })}
              </>
            ),
            valueClassName: styles.miniMetricGrid,
          },
          {
            label: copy.tiles.source,
            value: (
              <>
                {sourceEntries.map(({ type, label }) => {
                  const count = stats.sourceCounts[type];
                  const isUnknown = type === "unknown";
                  const title = isUnknown
                    ? copy.source.unknownTitle(count)
                    : copy.source.countTitle(label, count);
                  return (
                    <div key={type} className={styles.miniMetric} title={title}>
                      <span className={styles.kpiMetricLabel}>{label}</span>
                      <span
                        className={cn(
                          styles.kpiMetricValue,
                          count === 0 && styles.kpiMetricValueZero,
                          isUnknown && styles.kpiMetricValueSecondary,
                        )}
                      >
                        {count === 0 ? "—" : numberFormatter.format(count)}
                      </span>
                    </div>
                  );
                })}
              </>
            ),
            valueClassName: styles.miniMetricGrid,
          },
        ];
      })()
    : [];

  return (
    <section className="ai-card space-y-4 p-5">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <CardTitle icon={<FiGrid aria-hidden="true" />}>
            {copy.title}
          </CardTitle>
          <LinkButton
            href="/admin/documents"
            variant="outline"
            className="h-8 px-3 text-sm"
          >
            {copy.viewAll}
          </LinkButton>
        </div>
        <p className="ai-card-description">{copy.description}</p>
      </CardHeader>
      <CardContent className="space-y-4 p-3">
        {loadFailed ? (
          <AdminUnavailableNote>{copy.unavailable}</AdminUnavailableNote>
        ) : null}
        {stats ? (
          <>
            <GridPanel className={styles.kpiGrid}>
              {statTiles.map((tile) => (
                <RagDocumentsStatTile
                  key={tile.label}
                  label={tile.label}
                  value={tile.value}
                  valueClassName={tile.valueClassName}
                />
              ))}
            </GridPanel>
            <div className={styles.docTypeRow}>
              <div className={styles.docTypeLabel}>{copy.docTypes.heading}</div>
              <div className={styles.docTypeGrid}>
                {docTypeEntries.map(([type, count]) => {
                  const isUnknown = type === "unknown";
                  const isZero = count === 0 && !isUnknown;
                  const displayCount = numberFormatter.format(count);
                  const title = isZero
                    ? copy.docTypes.zeroTitle(type)
                    : isUnknown
                      ? copy.docTypes.unknownTitle
                      : undefined;

                  return (
                    <span
                      key={type}
                      className={cn(
                        styles.docTypeChip,
                        isZero && styles.docTypeChipZero,
                        isUnknown && styles.docTypeChipUnknown,
                      )}
                      title={title}
                    >
                      <span className={styles.docTypeChipLabel}>
                        {DOC_TYPE_LABELS[type] ?? type}
                      </span>
                      {!isZero && (
                        <span
                          className={cn(
                            styles.docTypeCount,
                            isZero && styles.docTypeCountMuted,
                            isZero && styles.docTypeChipZeroText,
                          )}
                        >
                          {displayCount}
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="ai-meta-text pl-1">{copy.statsUnavailable}</div>
        )}
      </CardContent>
    </section>
  );
}
