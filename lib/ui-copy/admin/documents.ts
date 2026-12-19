import { defineCopy } from "./define";

/** /admin/documents and a document's detail page. */
export const documentsCopy = defineCopy({
  visibility: {
    public: "Public",
    private: "Private",
  },
  status: {
    /** Title-cased label for a document with no status (list and filters). */
    unknown: "Unknown",
    /** A document's lifecycle status, keyed by the stored value. */
    active: "Active",
    missing: "Missing",
    archived: "Archived",
    softDeleted: "Soft deleted",
  },
  list: {
    page: "Documents",
    subtitle:
      "Which documents are in the RAG corpus, and which failed to sync or went missing?",
    card: {
      title: "Documents",
      description:
        "Browse all ingested documents and their associated metadata.",
    },
    loadError: {
      title: "Couldn't load documents",
      hint: "The documents table didn't answer, so this list is unknown, not empty. Your filters are kept; retry to read it again.",
      navigationHint:
        "The next page of documents didn't load. Retry to read it again.",
    },
    summary: {
      empty: "No documents to display yet.",
      range: (first: number, last: number, total: number) =>
        `Showing ${first}-${last} of ${total}.`,
    },
    empty: {
      title: "No documents found",
      helper: "Try adjusting your filters.",
      reset: "Reset filters",
    },
  },
  filters: {
    title: "Search & filters",
    description:
      "Find documents by ID, type, persona, visibility, source, or status.",
    labels: {
      search: "Search",
      docType: "Doc type",
      persona: "Persona",
      source: "Source",
      visibility: "Visibility",
      status: "Status",
    },
    searchPlaceholder: "Title or doc_id",
    any: "Any",
    reset: "Reset",
    apply: "Apply",
    activeFilters: "Active filters:",
    /** One active-filter token, e.g. `Persona=professional`. */
    token: (label: string, value: string) => `${label}=${value}`,
    quotedQuery: (query: string) => `"${query}"`,
    overflow: (count: number) => `+${count} more`,
  },
  table: {
    columns: {
      preview: "Preview",
      title: "Title",
      source: "Source",
      identifiers: "Identifiers",
      status: "Status",
      lastSync: "Last sync",
      lastIngested: "Last ingested",
      chunks: "Chunks",
    },
    missingSince: (day: string) => `Since ${day}`,
    fetchStatus: (status: string | number) => `Fetch: ${status}`,
    includedInRetrieval: "Included in retrieval",
    excludedFromRetrieval: "Excluded from retrieval",
    rawIdAvailable: "Raw ID available",
    noRawId: "No raw ID",
    never: "Never",
    chunksTitle: (count: number) => `Chunks: ${count}`,
    /** The pager under the table. */
    pagination: {
      previous: "Previous",
      next: "Next",
      pageOf: (page: string, totalPages: string) =>
        `Page ${page} of ${totalPages}`,
    },
  },
  idCell: {
    copyAriaLabel: {
      canonical: "Copy canonical document ID",
      raw: "Copy raw document ID",
    },
    copyTooltip: {
      copied: "Copied!",
      canonical: "Copy CANONICAL ID",
      raw: "Copy RAW ID",
    },
    rawAvailable: "RAW available",
    rawUnavailable: "RAW not available",
    identifier: "Identifier",
    raw: "Raw",
    canonical: "Canonical",
    rawMissing: "(not available)",
  },
  preview: {
    noPreview: "No preview available.",
    iconAlt: (title: string) => `${title} icon`,
  },
  detail: {
    page: "Document details",
    subtitle:
      "Is this document ingested and current, and is its metadata right?",
    lastIngestedPrefix: "Last ingested",
    notIngested: "Not ingested yet",
    nextAction: {
      softDeleted:
        "Document is soft-deleted; remove soft deletion to restore retrieval.",
      notionNotFound: "Check whether the Notion page was moved or deleted.",
      notionAuth: "Check Notion auth/token permissions for this source.",
      unreachable: "Verify the source is reachable and re-run ingestion.",
      notEligible:
        "Document is not eligible for retrieval; review status and ingestion.",
      none: "No action needed.",
    },
    toast: {
      saveFailed: "Failed to update metadata.",
      saved: "Metadata saved.",
      savedWithoutDocument: "Metadata updated, but no document returned.",
      unexpectedError: "Unexpected error.",
      rawCopied: "Raw metadata copied.",
      dismissAriaLabel: "Dismiss toast",
    },
    confirmLeave:
      "You have unsaved metadata changes. Discard changes and go back?",
    confirmDiscard: "Discard unsaved changes?",
    tagWarnings: {
      emptyTrimmed: "Empty tags were trimmed.",
      duplicatesMerged: "Duplicate tags were merged.",
    },
    documentCard: {
      title: "Document",
      openSourceAriaLabel: "Open source",
      unsavedChanges: "Unsaved changes",
      backToList: "Back to list",
      saveMetadata: "Save metadata",
      sourcePill: (source: string) => `Source: ${source}`,
      statusPill: (status: string) => `Status: ${status}`,
      unset: "Unset",
    },
    form: {
      sourceType: "Source type",
      docType: "Doc type",
      docTypeHelp: "Doc type signals how this source should be surfaced.",
      personaType: "Persona type",
      personaTypeHelp: "Persona type helps tailor the tone for this document.",
      public: "Public",
      publicHelp:
        "Controls whether this document is exposed to search and chat responses.",
      tags: "Tags (comma separated)",
      tagsPlaceholder: "tag-one, tag-two",
      tagsHelp:
        "Tags keep metadata structured; duplicates and whitespace are adjusted automatically.",
    },
    identifiers: {
      title: "Identifiers",
      description: "Raw and canonical IDs stored for this document.",
    },
    retrieval: {
      title: "Retrieval status",
      description: "Eligibility and diagnostics for retrieval.",
      eligible: (eligible: boolean) => `Eligible: ${eligible ? "YES" : "NO"}`,
      fetchStatus: (status: string | number) => `Fetch status: ${status}`,
      reason: (reason: string) => `Reason: ${reason}`,
      reasons: {
        included: "Included in retrieval.",
        excludedInactive: "Excluded (status must be active).",
        excludedSoftDeleted: "Excluded (soft-deleted).",
      },
      lastError: (error: string) => `Last error: ${error}`,
      suggestedNextAction: (action: string) =>
        `Suggested next action: ${action}`,
    },
    lifecycle: {
      title: "Lifecycle timeline",
      description: "Recent lifecycle events and sync metadata.",
      lastSyncAttempt: "Last sync attempt",
      lastSyncSuccess: "Last sync success",
      missingDetectedAt: "Missing detected at",
      softDeletedAt: "Soft deleted at",
      lastFetchStatus: "Last fetch status",
      lastFetchError: "Last fetch error",
      never: "Never",
    },
    stats: {
      title: "Stats",
      description: "Ingestion snapshot for this document.",
      chunks: "Chunks",
      characters: "Characters",
      lastIngested: "Last ingested",
      lastSourceUpdate: "Last source update",
      noChunks: "No chunks ingested yet.",
      shortDocument: (characters: string) => `Short document (${characters})`,
      outOfSync: "Out of sync",
    },
    rawMetadata: {
      title: "Raw metadata (Debug)",
      description: "Debug view of stored JSON.",
      show: "Show raw metadata",
      copyJson: "Copy JSON",
      disableWrap: "Disable wrap",
      wrapLines: "Wrap lines",
    },
    /** The floating banner shown while the metadata form has unsaved edits. */
    saveBanner: {
      message: "You have unsaved changes",
      discard: "Discard",
      save: "Save changes",
    },
  },
});
