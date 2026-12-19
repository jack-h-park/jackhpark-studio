import { defineCopy } from "./define";

/** /admin/ingestion, the run half: manual ingestion workflow, its log and summary, and recent runs. */
export const ingestionRunsCopy = defineCopy({
  manualIngestion: {
    title: "Manual ingestion",
    description:
      "Trigger manual ingestion for a Notion page or external URL and track the progress here.",
    runId: (runId: string) => `Run ID: ${runId}`,
    /** The pill beside the description, for the run started from this panel. */
    status: {
      idle: "Idle",
      inProgress: "In progress",
      success: "Succeeded",
      completedWithErrors: "Completed with errors",
      failed: "Failed",
    },
    completedNotice:
      "Ingestion run completed. Refresh the dashboard to see the latest data.",
    refreshDashboard: "Refresh dashboard",
    /** Shown under the sync strategy step, set by the form's own checks or a failed request. */
    errors: {
      notionPageRequired: "Enter at least one Notion page ID or URL.",
      urlRequired: "Enter at least one URL to ingest.",
      urlInvalid: "Enter a valid URL.",
      urlProtocol: "Only HTTP and HTTPS URLs are supported.",
      requestFailed: (status: number) => `Request failed. (${status})`,
      serverInitFailed: (status: number) =>
        `Server error (${status}): the API route failed to initialize. Check server logs for details.`,
      streamingUnsupported:
        "Streaming responses are not supported in this browser.",
      endedUnexpectedly: "Manual ingestion ended unexpectedly.",
      runFailed: "An error occurred while running manual ingestion.",
    },
  },
  workflow: {
    source: {
      title: "Source",
      notionHint: "Sync from your workspace.",
      urlHint: "Fetch a public article.",
    },
    scope: {
      title: "Ingestion scope",
      notionHint: "Pages to ingest",
      urlHint: "URL to ingest",
      workspace: {
        label: "Ingest all pages in this workspace",
        description:
          "Re-scan and ingest every page across the entire workspace.",
      },
      selected: {
        label: "Ingest only selected page(s)",
        description:
          "Ingest only the page(s) you choose. Optionally include pages directly linked from them.",
      },
      pageInputLabel: "Select page(s) to ingest",
      pageInputLocked:
        "Enabled when ‘Ingest only selected page(s)’ is selected.",
      pageInputPlaceholder: "Search or enter a Notion page ID…",
      pageInputHelp:
        "Paste the full shared link or the 32-character page ID from Notion. You can enter multiple IDs separated by commas, spaces, or new lines.",
      includeLinked: {
        label: "Include linked pages",
        description:
          "Also ingest pages directly linked from the selected page(s), such as child pages and link-to-page references. (Does not scan the entire workspace.)",
      },
      includeLinkedNoEffect:
        "This option has no effect when ingesting the entire workspace.",
      urlInputLabel: "URL to ingest",
      urlInputPlaceholder: "https://example.com/article",
      urlInputHelp:
        "Enter a public HTTP(S) link. Use the scope above to skip unchanged articles or force a full refresh.",
    },
    execution: {
      title: "Execution",
      hint: "Runs on the server and streams logs below.",
      run: "Run manually",
      running: "Running",
      overallProgress: "Overall progress",
      pagesCompleted: "pages completed",
      basedOnProcessedTotal: "· based on processed total",
      currentPage: "Current page",
    },
  },
  syncStrategy: {
    title: "Sync strategy",
    hint: "Choose how to refresh your content and which embeddings to use.",
    method: {
      label: "Sync method",
      hint: "Choose which pages to include in this run.",
      partial: {
        label: "Only pages with changes",
        description:
          "Only ingest pages that have changed since the last run. Ideal when updates are infrequent and you want to avoid unnecessary runs.",
      },
      full: {
        label: "Re-ingest all pages",
        description:
          "Re-ingest all selected pages regardless of detected changes. Useful for manual refreshes or when you need to rebuild embeddings.",
      },
    },
    embeddingModel: {
      label: "Embedding model",
      hint: "Determines which embedding space is used for this run.",
    },
    /** A run's ingestion type, as the recent-runs filter and table name it. */
    ingestionType: {
      full: "Full",
      partial: "Partial",
    },
  },
  manualRunLog: {
    title: "Run log",
    noLogs: "No logs yet",
    entryCount: (count: number) => `${count} entr${count === 1 ? "y" : "ies"}`,
    autoScroll: "Auto-scroll to latest",
    emptyTitle: "No logs yet; run ingestion to populate entries.",
    emptyHint: "Execution logs will stream here once you start a run.",
    /** Lines the browser writes into the log itself; server lines arrive as-is. */
    lines: {
      supabaseRunId: (runId: string) => `Supabase run ID: ${runId}`,
      finishedSuccessfully: "Manual ingestion finished successfully.",
      startWorkspace: (ingestionType: string) =>
        `Starting manual ${ingestionType} workspace-wide ingestion.`,
      startSelected: (ingestionType: string, includeLinkedPages: boolean) =>
        `Starting manual ${ingestionType} ingestion for the selected page(s)${
          includeLinkedPages ? " (including linked pages)" : ""
        }.`,
      startUrl: (ingestionType: string) =>
        `Starting manual ${ingestionType} ingestion for the provided URL.`,
    },
  },
  manualRunSummary: {
    title: "Run summary",
    /** The header line splits around the counts, which render as styled numbers; the spaces between parts live in the markup. */
    header: {
      failed: (errorCount: number) =>
        `Completed with failures — Failed ${errorCount}`,
      processed: "Processed",
      documents: "documents —",
      errors: "errors",
      added: "added ·",
      updated: "updated ·",
      skipped: "skipped",
      noChanges: "no changes detected",
    },
    groups: {
      documentOutcome: "Document outcome",
      indexImpact: "Index impact",
      health: "Health",
    },
    tiles: {
      documentsProcessed: "Documents processed",
      documentsUpdated: "Documents updated",
      documentsAdded: "Documents added",
      documentsSkipped: "Documents skipped",
      chunksAdded: "Chunks added",
      chunksUpdated: "Chunks updated",
      contentAdded: "Content added",
      contentUpdated: "Content updated",
      errors: "Errors",
    },
    noErrors: "No errors detected",
  },
  recentRuns: {
    title: "Recent runs",
    subtitle: "Latest ingestion activity from manual and scheduled jobs.",
    confirmDelete: (runId: string, startedAt: string) =>
      `Delete run ${runId} from ${startedAt}? This action cannot be undone.`,
    errors: {
      fetchFailed: "Failed to fetch runs.",
      fetchUnexpected: "Unexpected error fetching runs.",
      deleteFailed: "Failed to delete run.",
      deleteUnexpected: "Unexpected error deleting run.",
    },
    filters: {
      status: {
        label: "Status",
        ariaLabel: "Filter runs by status",
        all: "All statuses",
      },
      type: {
        label: "Type",
        ariaLabel: "Filter runs by ingestion type",
        all: "All types",
      },
      source: {
        label: "Source",
        ariaLabel: "Filter runs by source",
        all: "All sources",
      },
      embedding: {
        label: "Embedding model",
        ariaLabel: "Filter runs by embedding model",
        all: "All models",
      },
      startedAfter: "Started after",
      startedBefore: "Started before",
      reset: "Reset view",
      hideSkipped: "Hide skipped runs",
    },
    table: {
      summary: {
        notLoaded: "Runs not loaded.",
        empty: "No runs to display yet.",
        showing: (start: string, end: string, total: string, count: number) =>
          `Showing ${start}-${end} of ${total} run${count === 1 ? "" : "s"}.`,
      },
      columns: {
        started: "Started",
        outcome: "Outcome",
        embedding: "Embedding",
        duration: "Duration",
        chunks: "Chunks (+ / ~)",
        docs: "Docs (+ / ~ / −)",
        dataAdded: "Data added",
        dataUpdated: "Data updated",
        actions: "Actions",
      },
      noChanges: "No changes",
      chunksTitle: (added: string, updated: string) =>
        `Chunks — Added: ${added}, Updated: ${updated}`,
      docsTitle: (added: string, updated: string, skipped: string | null) =>
        `Docs — Added: ${added}, Updated: ${updated}${
          skipped !== null ? `, Skipped: ${skipped}` : ""
        }`,
      actions: {
        delete: "Delete",
        deleting: "Deleting…",
        page: "Page",
        openPageAriaLabel: "Open page in a new tab",
        showDetails: "Show run details",
        hideDetails: "Hide run details",
      },
      unknownHistory: "Run history is unknown until the read succeeds.",
      noMatches: "No runs match your filters.",
      clearFilters: (activeFilterCount: number) =>
        `Clear filters (${activeFilterCount})`,
      noRunsRecorded: "No ingestion runs recorded yet.",
      previous: "Previous",
      next: "Next",
      pageOf: (page: string, totalPages: string) =>
        `Page ${page} of ${totalPages}`,
    },
  },
  /** A run's error-log button and the drawer it opens. */
  errorLog: {
    issueCount: (count: number) =>
      count === 1 ? "1 issue" : `${count} issues`,
    title: "Error logs",
    titleForRun: (runId: string) => `Run ${runId} – Error logs`,
    logCount: (count: number) => (count === 1 ? "1 log" : `${count} logs`),
    dialogLabel: "Error log details",
    close: "Close error log details",
    empty: "No error logs recorded.",
  },
  runDetail: {
    pageId: "Page ID",
    rootPageId: "Root page ID",
    pageLink: "Page link",
    finished: "Finished",
    chunks: "Chunks",
    documents: "Documents",
    data: "Data",
    added: "Added",
    updated: "Updated",
    skipped: "Skipped",
    notes: "Notes",
    issue: "Issue:",
  },
  /** Labels for a stored run status, shared by the recent-runs filter and System Health. */
  runStatus: {
    inProgress: "In progress",
    success: "Success",
    completedWithErrors: "Completed with errors",
    failed: "Failed",
  },
  /** How a run's embedding model is named when the stored value is missing or compacted. */
  runEmbedding: {
    unknownModel: "Unknown model",
    unknown: "Unknown",
    genericProvider: "Model",
    providers: {
      openai: "OpenAI",
      gemini: "Gemini",
      anthropic: "Anthropic",
      ollama: "Ollama",
      lmstudio: "LM Studio",
    },
  },
});
