import { defineCopy } from "./define";

/**
 * /admin/ingestion, the read-only half: page header and section titles, System
 * Health, the dataset snapshot, lifecycle summary, RAG documents overview,
 * snapshot preview and the public-site refresh panel.
 */
export const ingestionOverviewCopy = defineCopy({
  page: {
    name: "Ingestion",
    /** The page header subtitle: the question the page answers. */
    subtitle:
      "Is the RAG corpus healthy and current, or does it need a manual run?",
    /** Subject of the load alert: "Some ingestion data couldn't be loaded". */
    loadSubject: "ingestion data",
    /** The independent reads behind the page, named in the load alert. */
    readSources: {
      snapshots: "Dataset snapshots",
      runs: "Run history",
      documentStats: "Document counts",
      lifecycle: "Lifecycle counts",
    },
    /** Shown by Recent runs when the server-side run read failed. */
    runHistoryUnreadable: "Run history couldn't be read.",
  },
  sections: {
    pipelineHealth: "Pipeline health",
    dataset: "Dataset",
  },
  systemHealth: {
    title: "System health",
    description:
      "Errors and skipped documents come from the latest run; queue figures were captured with the latest snapshot.",
    queueState: "Queue state",
    tiles: {
      lastRun: "Last run",
      duration: "Duration",
      errors: "Errors",
      docsSkipped: "Docs skipped",
      queueDepth: "Queue depth",
      pendingRuns: "Pending runs",
      retryCount: "Retry count",
      lastFailure: "Last failure",
    },
    facts: {
      lastRunId: "Last run ID",
      started: "Started",
      updated: "Updated",
      snapshotCaptured: "Snapshot captured",
      lastFailureRunId: "Last failure run ID",
      lastFailureAt: "Last failure at",
    },
    status: {
      unknown: "Unknown",
      failed: "Failed",
      stale: "Stale",
    },
    noFailures: "No failures recorded.",
    /** The age line under the Last run tile. */
    lastRunAge: {
      unknown: "No result recorded yet",
      stale: (age: string, expected: string) =>
        `Stale: last result ${age} ago, runs are expected ${expected}`,
      fresh: (age: string) => `${age} ago`,
    },
  },
  datasetSnapshot: {
    title: "Dataset snapshot",
    description:
      "Latest captured totals from the most recent dataset snapshot.",
    emptyHint:
      "Snapshot history will appear after the next successful ingestion run.",
    unavailable:
      "Snapshot history couldn't be read, so the dataset state is unknown.",
    empty:
      "No snapshot records found. Run an ingestion job to capture the initial dataset state.",
    unknownModel: "Unknown model",
    metrics: {
      documents: "Documents",
      chunks: "Chunks",
      characters: "Characters",
    },
    meta: {
      captured: "Captured",
      ingestionMode: "Ingestion mode",
      embeddingModel: "Embedding model",
      sourceRun: "Source run",
      schemaVersion: "Schema version",
    },
    schemaVersionHint:
      "Internal format version of snapshot records; it only changes when the ingestion pipeline's data shape changes.",
    copyRunId: {
      ariaLabel: "Copy to clipboard",
      ariaLabelCopied: "Copied",
      title: "Copy run ID",
      titleCopied: "Copied!",
    },
    trend: {
      title: "Document trend",
      lastCaptures: (count: number) => `Last ${count} captures`,
      sparklineAriaLabel: "Snapshot trend sparkline",
      range: (min: string, max: string) => `Range: ${min}–${max} docs`,
      vsPrevious: (percent: string) => `${percent} vs prev.`,
      needsHistory: "More history needed for trend",
    },
    recentSnapshots: {
      title: "Recent snapshots",
      comparing: (count: number) =>
        `Comparing the most recent ${count} captures.`,
      rowSummary: (docs: string, chunks: string, size: string) =>
        `Docs ${docs} · Chunks ${chunks} · Characters ${size}`,
      rowTitle: (row: {
        docs: string;
        docsDelta: string;
        chunks: string;
        chunksDelta: string;
        size: string;
        sizeDelta: string;
        embedding: string;
      }) =>
        `Docs ${row.docs} (Δ ${row.docsDelta}) · Chunks ${row.chunks} (Δ ${row.chunksDelta}) · Characters ${row.size} (Δ ${row.sizeDelta}) · ${row.embedding}`,
      rowAriaLabel: (capturedAt: string | null, summary: string) =>
        `Snapshot captured ${capturedAt ?? "unknown date"} · ${summary}`,
      docsDelta: (delta: string) => `${delta} docs`,
      chunksDelta: (delta: string) => `${delta} chunks`,
      noChange: "No change",
      latest: "LATEST",
    },
  },
  lifecycleSummary: {
    title: "Lifecycle summary",
    unavailable: (window: string) =>
      `Lifecycle counts couldn't be read, so missing docs, soft deletes and auth errors (${window}) are unknown.`,
    tiles: {
      missing: (window: string) => `Missing docs (${window})`,
      softDeleted: "Soft deleted",
      authErrors: (window: string) => `Auth errors (${window})`,
    },
    alerts: {
      missing: "May need re-sync",
      authErrors: "Check source permissions",
    },
    /** Compact recent-window label, "7d". */
    windowLabel: (days: number) => `${days}d`,
  },
  ragDocumentsOverview: {
    title: "RAG documents overview",
    viewAll: "View all documents",
    description: "Breakdown by persona, source, and visibility.",
    unavailable:
      "Document counts couldn't be read, so this breakdown is unknown.",
    statsUnavailable: "Unable to load document stats right now.",
    tiles: {
      total: "Total documents",
      visibility: "Visibility",
      persona: "Persona",
      source: "Source",
    },
    visibility: {
      public: "Public",
      private: "Private",
      publicTitle: (count: number) => `Public: ${count} documents`,
      privateTitle: (count: number) => `Private: ${count} documents`,
      none: "No public/private docs",
    },
    persona: {
      personal: "Personal",
      professional: "Professional",
      hybrid: "Hybrid",
      unassigned: "Unassigned",
      unassignedTitle: "Persona not set on these documents.",
    },
    source: {
      notion: "Notion",
      url: "URL",
      unknown: "Unknown",
      unknownTitle: (count: number) =>
        `Source not identified: ${count} documents`,
      countTitle: (label: string, count: number) =>
        `${label}: ${count} documents`,
    },
    docTypes: {
      heading: "By doc type",
      kbArticle: "KB article",
      insightNote: "Insight note",
      projectArticle: "Project article",
      zeroTitle: (type: string) => `${type}: 0 documents`,
      unknownTitle: "Missing/unknown doc_type",
    },
  },
  snapshotPreview: {
    title: "Snapshot preview",
    selectedFrom: "Selected from recent snapshots",
    noTimestamp: "No timestamp",
    selectPrompt: "Select a snapshot to preview details",
    fields: {
      docs: "Docs",
      chunks: "Chunks",
      characters: "Characters",
      embeddingModel: "Embedding model",
      ingestionMode: "Ingestion mode",
      schemaVersion: "Schema version",
      relatedRun: "Related run",
    },
    viewInRecentRuns: "View in recent runs →",
    deltas: {
      docs: "Docs change",
      chunks: "Chunks change",
      characters: "Character change",
    },
    /** Tooltip on a delta value: "Docs change +12". */
    deltaTitle: (label: string, value: string) => `${label} ${value}`,
  },
  publicSiteRefresh: {
    title: "Public site refresh",
    description:
      "After editing Notion, enter /studio or another canonical public URL path to refresh one page.",
    pathLabel: "Public path",
    submit: "Refresh this page",
    status: {
      idle: "Ready",
      refreshing: "Refreshing",
      success: "Refreshed",
      error: "Error",
    },
    messages: {
      enterPath: "Enter a public page path.",
      refreshFailed: "Unable to refresh this page.",
      refreshed: (path: string) => `Refreshed ${path}.`,
      refreshedChatRequested: (path: string) =>
        `Refreshed ${path}. Chat cache refresh requested; propagation is not verified. Do not repeat this action to check it.`,
      refreshedChatUnverified: (path: string) =>
        `Refreshed ${path}. Chat cache propagation is not verified. Do not repeat this action to check it.`,
    },
  },
  faultCount: {
    /** A fault count of zero: an explicit all-clear, never a blank. */
    allClear: "None",
  },
  freshness: {
    daily: "daily",
    everyDays: (days: number) => `every ${days} days`,
    everyHours: (hours: number) => `every ${hours}h`,
    everyMinutes: (minutes: number) => `every ${minutes}m`,
    /** A compact age: "45m", "26h", "3d". */
    ageMinutes: (minutes: number) => `${minutes}m`,
    ageHours: (hours: number) => `${hours}h`,
    ageDays: (days: number) => `${days}d`,
  },
  formats: {
    /** Character counts are labelled in characters, not bytes. */
    characters: (formatted: string) => `${formatted} chars`,
    /** A run's wall time: "45s", "2m 8s". */
    durationSeconds: (seconds: number) => `${seconds}s`,
    durationMinutes: (minutes: number, seconds: number) =>
      `${minutes}m ${seconds}s`,
    ingestionMode: {
      full: "Full sync",
      partial: "Partial sync",
      incremental: "Incremental",
    },
  },
});
