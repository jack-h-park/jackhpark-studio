import type { GetServerSideProps } from "next";
import type { JSX } from "react";
import Head from "next/head";
import { useRouter } from "next/router";

import type {
  DatasetSnapshotOverview,
  LifecycleSummary,
  RecentRunsSnapshot,
  SystemHealthOverview,
} from "@/lib/admin/ingestion-types";
import { LifecycleSummarySection } from "@/components/admin/ingestion/LifecycleSummarySection";
import { ManualIngestionPanel } from "@/components/admin/ingestion/ManualIngestionPanel";
import { PublicSiteRefreshPanel } from "@/components/admin/ingestion/PublicSiteRefreshPanel";
import { RagDocumentsOverview } from "@/components/admin/ingestion/RagDocumentsOverview";
import { RecentRunsSection } from "@/components/admin/ingestion/RecentRunsSection";
import { SnapshotPreviewPanel } from "@/components/admin/ingestion/SnapshotPreviewPanel";
import { SystemHealthSection } from "@/components/admin/ingestion/SystemHealthSection";
import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { AdminLoadAlert } from "@/components/admin/states/AdminLoadAlert";
import {
  SNAPSHOT_HISTORY_LIMIT,
  toSnapshotSummary,
} from "@/lib/admin/ingestion-formatters";
import { getStringMetadata } from "@/lib/admin/ingestion-metadata";
import {
  DEFAULT_RUNS_PAGE_SIZE,
  normalizeRunRecord,
  type RunRecord,
} from "@/lib/admin/ingestion-runs";
import {
  computeDocumentStats,
  normalizeRagDocument,
  type RagDocumentRecord,
  type RagDocumentStats,
} from "@/lib/admin/rag-documents";
import {
  normalizeSnapshotRecord,
  type SnapshotRecord,
} from "@/lib/admin/rag-snapshot";
import {
  type AdminReadFailure,
  summarizeReadFailures,
  toReadFailure,
} from "@/lib/admin/read-failures";
import {
  type AdminLocaleProps,
  readAdminLocale,
} from "@/lib/admin/request-locale";
import { assessRunFreshness } from "@/lib/admin/run-freshness";
import {
  loadCanonicalPageLookup,
  resolvePublicPageUrl,
} from "@/lib/server/page-url";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { adminTabTitle } from "@/lib/tab-title";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

type PageProps = AdminLocaleProps & {
  datasetSnapshot: DatasetSnapshotOverview;
  systemHealth: SystemHealthOverview;
  recentRuns: RecentRunsSnapshot;
  documentsStats: RagDocumentStats | null;
  /** Null when the lifecycle read failed: the counts are unknown, not zero. */
  lifecycleSummary: LifecycleSummary | null;
  lifecycleWindowLabel: string;
  readFailures: AdminReadFailure[];
};

function IngestionDashboard({
  datasetSnapshot,
  systemHealth,
  recentRuns,
  documentsStats,
  lifecycleSummary,
  lifecycleWindowLabel,
  readFailures,
}: PageProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion;
  const PAGE_NAME = copy.page.name;
  const PAGE_TAB_TITLE = adminTabTitle(PAGE_NAME);
  const PAGE_QUESTION = copy.page.subtitle;
  /** The independent reads behind this page, named for the owner. */
  const READ_SOURCES = copy.page.readSources;
  const router = useRouter();
  const loadSummary = summarizeReadFailures(
    readFailures,
    Object.keys(READ_SOURCES).length,
    copy.page.loadSubject,
    adminCopy,
  );
  const failedSources = new Set(readFailures.map((f) => f.source));

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>

      <AdminPageShell
        section="ingestion"
        page={PAGE_NAME}
        header={{ title: PAGE_NAME, subtitle: PAGE_QUESTION }}
      >
        <div className="mb-6 space-y-8">
          {loadSummary.kind === "ok" ? null : (
            <AdminLoadAlert
              title={loadSummary.title}
              hint={loadSummary.hint}
              details={loadSummary.details}
              onRetry={() => router.reload()}
            />
          )}

          <div className="space-y-3">
            <h2 className="t-h2 pl-1">{copy.sections.pipelineHealth}</h2>
            <SystemHealthSection health={systemHealth} />
            <LifecycleSummarySection
              summary={lifecycleSummary}
              recentWindowLabel={lifecycleWindowLabel}
            />
          </div>

          <div className="space-y-3">
            <h2 className="t-h2 pl-1">{copy.sections.dataset}</h2>
            <SnapshotPreviewPanel overview={datasetSnapshot} />
            <RagDocumentsOverview
              stats={documentsStats}
              loadFailed={failedSources.has(READ_SOURCES.documentStats)}
            />
          </div>

          <PublicSiteRefreshPanel />
          <ManualIngestionPanel />
          <RecentRunsSection initial={recentRuns} />
        </div>
      </AdminPageShell>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PageProps> = async (
  context,
) => {
  const {
    adminLocale,
    adminViaGateway,
    copy: adminCopy,
  } = readAdminLocale(context.req);
  const copy = adminCopy.ingestion;
  /** The independent reads behind this page, named for the owner. */
  const READ_SOURCES = copy.page.readSources;
  const supabase = getSupabaseAdminClient();
  const pageSize = DEFAULT_RUNS_PAGE_SIZE;
  const canonicalLookupPromise = loadCanonicalPageLookup();
  const readFailures: AdminReadFailure[] = [];
  const [
    { data: snapshotRows, error: snapshotError },
    { data: runsData, count: runsCount, error: runsError },
  ] = await Promise.all([
    supabase
      .from("rag_snapshot")
      .select(
        "id, captured_at, schema_version, run_id, run_status, run_started_at, run_ended_at, run_duration_ms, run_error_count, run_documents_skipped, embedding_provider, ingestion_mode, total_documents, total_chunks, total_characters, delta_documents, delta_chunks, delta_characters, error_count, skipped_documents, queue_depth, retry_count, pending_runs, metadata",
      )
      .order("captured_at", { ascending: false })
      .limit(SNAPSHOT_HISTORY_LIMIT),
    supabase
      .from("rag_ingest_runs")
      .select(
        "id, source, ingestion_type, partial_reason, status, started_at, ended_at, duration_ms, documents_processed, documents_added, documents_updated, documents_skipped, chunks_added, chunks_updated, characters_added, characters_updated, error_count, error_logs, metadata",
        { count: "exact" },
      )
      .order("started_at", { ascending: false })
      .range(0, pageSize - 1),
  ]);
  const canonicalLookup = await canonicalLookupPromise;
  if (snapshotError) {
    readFailures.push(
      toReadFailure(READ_SOURCES.snapshots, snapshotError, adminCopy),
    );
  }
  if (runsError) {
    readFailures.push(toReadFailure(READ_SOURCES.runs, runsError, adminCopy));
  }

  const runs: RunRecord[] = (runsData ?? []).map((run: unknown) =>
    normalizeRunRecord(run),
  );
  for (const run of runs) {
    const pageId = getStringMetadata(run.metadata, "pageId");
    const publicUrl = resolvePublicPageUrl(pageId, canonicalLookup);
    if (publicUrl) {
      run.metadata = {
        ...run.metadata,
        publicPageUrl: publicUrl,
      };
    }
  }
  const totalCount = runsCount ?? runs.length;
  const totalPages =
    pageSize > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  const snapshotRecords: SnapshotRecord[] = (snapshotRows ?? [])
    .map((row: unknown) => normalizeSnapshotRecord(row))
    .filter(
      (entry: SnapshotRecord | null): entry is SnapshotRecord => entry !== null,
    );

  const snapshotSummaries = snapshotRecords.map((snapshot) =>
    toSnapshotSummary(snapshot),
  );

  const datasetSnapshot: DatasetSnapshotOverview = {
    latest: snapshotSummaries[0] ?? null,
    history: snapshotSummaries,
    loadFailed: Boolean(snapshotError),
  };

  const latestSnapshotRecord = snapshotRecords[0] ?? null;
  const latestRun = runs[0] ?? null;
  const lastFailureRun =
    runs.find(
      (run) =>
        run.status === "failed" || run.status === "completed_with_errors",
    ) ?? null;

  const [
    { data: statsData, error: statsError },
    { data: docsData, error: docsError },
  ] = await Promise.all([
    supabase
      .from("rag_documents")
      .select("doc_id, metadata")
      .order("last_ingested_at", { ascending: false })
      .limit(2000),
    supabase
      .from("rag_documents")
      .select("doc_id, status, last_sync_attempt_at, last_fetch_status")
      .order("last_ingested_at", { ascending: false })
      .limit(2000),
  ]);

  if (statsError) {
    readFailures.push(
      toReadFailure(READ_SOURCES.documentStats, statsError, adminCopy),
    );
  }
  if (docsError) {
    readFailures.push(
      toReadFailure(READ_SOURCES.lifecycle, docsError, adminCopy),
    );
  }

  const documentsStats = statsError
    ? null
    : computeDocumentStats(
        (statsData ?? [])
          .map((row: unknown) => normalizeRagDocument(row))
          .filter(
            (doc: RagDocumentRecord | null): doc is RagDocumentRecord =>
              doc !== null && typeof doc.doc_id === "string",
          ),
      );

  const normalizedDocs: RagDocumentRecord[] = (docsData ?? [])
    .map((row: unknown) => normalizeRagDocument(row))
    .filter(
      (doc: RagDocumentRecord | null): doc is RagDocumentRecord =>
        doc !== null && typeof doc.doc_id === "string",
    );

  const recentWindowDays = 7;
  const recentWindowMs = recentWindowDays * 24 * 60 * 60 * 1000;
  const cutoffMs = Date.now() - recentWindowMs;
  const recentAttempts = normalizedDocs.filter((doc) => {
    if (!doc.last_sync_attempt_at) return false;
    const ts = new Date(doc.last_sync_attempt_at).getTime();
    return Number.isFinite(ts) && ts >= cutoffMs;
  });
  const recentMissingCount = recentAttempts.filter(
    (doc) => doc.status === "missing",
  ).length;
  const softDeletedCount = normalizedDocs.filter(
    (doc) => doc.status === "soft_deleted",
  ).length;
  const recentAuthErrorCount = recentAttempts.filter(
    (doc) => doc.last_fetch_status === 401 || doc.last_fetch_status === 403,
  ).length;

  const lastResultAt =
    latestSnapshotRecord?.runEndedAt ??
    latestRun?.ended_at ??
    latestSnapshotRecord?.runStartedAt ??
    latestRun?.started_at ??
    null;

  const systemHealth: SystemHealthOverview = {
    runId: latestSnapshotRecord?.runId ?? latestRun?.id ?? null,
    status:
      latestSnapshotRecord?.runStatus ??
      (latestRun ? latestRun.status : "unknown"),
    startedAt:
      latestSnapshotRecord?.runStartedAt ?? latestRun?.started_at ?? null,
    endedAt: latestSnapshotRecord?.runEndedAt ?? latestRun?.ended_at ?? null,
    durationMs:
      latestSnapshotRecord?.runDurationMs ?? latestRun?.duration_ms ?? null,
    errorCount:
      latestSnapshotRecord?.errorCount ??
      latestSnapshotRecord?.runErrorCount ??
      latestRun?.error_count ??
      null,
    documentsSkipped:
      latestSnapshotRecord?.skippedDocuments ??
      latestSnapshotRecord?.runDocumentsSkipped ??
      latestRun?.documents_skipped ??
      null,
    queueDepth: latestSnapshotRecord?.queueDepth ?? null,
    retryCount: latestSnapshotRecord?.retryCount ?? null,
    pendingRuns: latestSnapshotRecord?.pendingRuns ?? null,
    lastFailureRunId: lastFailureRun?.id ?? null,
    lastFailureAt:
      lastFailureRun?.ended_at ?? lastFailureRun?.started_at ?? null,
    lastFailureStatus: lastFailureRun?.status ?? null,
    snapshotCapturedAt: latestSnapshotRecord?.capturedAt ?? null,
    freshness: assessRunFreshness({ lastResultAt, nowMs: Date.now() }),
  };

  return {
    props: {
      adminLocale,
      adminViaGateway,
      datasetSnapshot,
      systemHealth,
      recentRuns: {
        runs,
        page: 1,
        pageSize,
        totalCount,
        totalPages,
        error: runsError ? copy.page.runHistoryUnreadable : null,
      },
      documentsStats,
      lifecycleSummary: docsError
        ? null
        : {
            recentMissingCount,
            softDeletedCount,
            recentAuthErrorCount,
            recentWindowLabel:
              copy.lifecycleSummary.windowLabel(recentWindowDays),
          },
      lifecycleWindowLabel: copy.lifecycleSummary.windowLabel(recentWindowDays),
      readFailures,
    },
  };
};

export default IngestionDashboard;
