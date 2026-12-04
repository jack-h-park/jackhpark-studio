import type { GetServerSideProps } from "next";
import type { ExtendedRecordMap } from "notion-types";
import { FiExternalLink } from "@react-icons/all-files/fi/FiExternalLink";
import Head from "next/head";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { IngestionSubNav } from "@/components/admin/navigation/IngestionSubNav";
import { DocumentIdCell } from "@/components/admin/rag/DocumentIdCell";
import { AiPageChrome } from "@/components/AiPageChrome";
import {
  Button,
  buttonSizeStyles,
  buttonVariantStyles,
} from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckboxChoice } from "@/components/ui/checkbox";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/ui/stat-card";
import { StatusPill } from "@/components/ui/status-pill";
import { cn } from "@/components/ui/utils";
import {
  normalizeRagDocument,
  type RagDocumentRecord,
} from "@/lib/admin/rag-documents";
import { copyToClipboard } from "@/lib/clipboard";
import { DOC_TYPE_OPTIONS, PERSONA_TYPE_OPTIONS } from "@/lib/rag/metadata";
import { loadNotionNavigationHeader } from "@/lib/server/notion-header";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { adminTabTitle } from "@/lib/tab-title";

function highlightJson(json: string): React.ReactNode[] {
  // eslint-disable-next-line security/detect-unsafe-regex
  const regex = /("[^"]*"\s*:?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match;
  let keyCounter = 0;

  while ((match = regex.exec(json)) !== null) {
    const matchIndex = match.index;
    const matchedText = match[0];

    if (matchIndex > lastIndex) {
      parts.push(json.slice(lastIndex, matchIndex));
    }

    if (matchedText.endsWith(":")) {
      parts.push(
        <span key={`key-${keyCounter++}`} className="ai-json-key">
          {matchedText.slice(0, -1)}
        </span>,
        ":",
      );
    } else if (matchedText.startsWith('"')) {
      parts.push(
        <span key={`str-${keyCounter++}`} className="ai-json-string">
          {matchedText}
        </span>,
      );
    } else if (matchedText === "true" || matchedText === "false") {
      parts.push(
        <span key={`bool-${keyCounter++}`} className="ai-json-boolean">
          {matchedText}
        </span>,
      );
    } else if (matchedText === "null") {
      parts.push(
        <span key={`null-${keyCounter++}`} className="ai-json-null">
          {matchedText}
        </span>,
      );
    } else {
      parts.push(
        <span key={`num-${keyCounter++}`} className="ai-json-number">
          {matchedText}
        </span>,
      );
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < json.length) {
    parts.push(json.slice(lastIndex));
  }

  return parts;
}

const PAGE_TITLE = "RAG Document Details";
const PAGE_TAB_TITLE = adminTabTitle("Document details");

function getStatusPillVariant(
  status: RagDocumentRecord["status"],
): "success" | "warning" | "error" | "info" | "muted" {
  switch (status) {
    case "active":
      return "success";
    case "missing":
      return "warning";
    case "archived":
      return "info";
    case "soft_deleted":
      return "muted";
    default:
      return "muted";
  }
}

function formatStatusLabel(status: RagDocumentRecord["status"]): string {
  if (!status) {
    return "unknown";
  }
  return status.replaceAll("_", " ");
}

function isRetrievalEligible(status: RagDocumentRecord["status"]): boolean {
  return status === "active";
}

type PageProps = {
  document: RagDocumentRecord;
  headerRecordMap: ExtendedRecordMap | null;
  headerBlockId: string;
};

function formatNumber(value: number | null | undefined): string {
  return typeof value === "number" ? value.toLocaleString() : "—";
}

type TagNormalization = {
  tags: string[];
  removedDuplicates: boolean;
  hadEmptySegments: boolean;
};

function normalizeTagInput(value: string): TagNormalization {
  const segments = value.split(",");
  const seen = new Set<string>();
  const tags: string[] = [];
  let removedDuplicates = false;
  let hadEmptySegments = false;

  for (const segment of segments) {
    const trimmed = segment.trim();
    if (!trimmed) {
      if (segment.length > 0) {
        hadEmptySegments = true;
      }
      continue;
    }

    if (seen.has(trimmed)) {
      removedDuplicates = true;
      continue;
    }

    seen.add(trimmed);
    tags.push(trimmed);
  }

  return { tags, removedDuplicates, hadEmptySegments };
}

function normalizeTagList(tags?: string[] | null): string[] {
  const seen = new Set<string>();
  return (tags ?? [])
    .map((tag) => tag.trim())
    .filter(Boolean)
    .filter((tag) => {
      if (seen.has(tag)) {
        return false;
      }
      seen.add(tag);
      return true;
    });
}

type MetadataSnapshot = {
  docType: string;
  personaType: string;
  isPublic: boolean | undefined;
  tags: string[];
};

function createMetadataSnapshot(document: RagDocumentRecord): MetadataSnapshot {
  return {
    docType: document.metadata?.doc_type ?? "",
    personaType: document.metadata?.persona_type ?? "",
    isPublic:
      typeof document.metadata?.is_public === "boolean"
        ? document.metadata.is_public
        : undefined,
    tags: normalizeTagList(document.metadata?.tags ?? []),
  };
}

function areTagListsEqual(a: string[], b: string[]) {
  if (a.length !== b.length) {
    return false;
  }
  return a.every((value, index) => value === b[index]);
}

export default function AdminDocumentDetailPage({
  document,
  headerRecordMap,
  headerBlockId,
}: PageProps) {
  const router = useRouter();
  const [docType, setDocType] = useState(document.metadata?.doc_type ?? "");
  const [personaType, setPersonaType] = useState(
    document.metadata?.persona_type ?? "",
  );
  const [isPublic, setIsPublic] = useState<boolean | undefined>(
    typeof document.metadata?.is_public === "boolean"
      ? document.metadata.is_public
      : undefined,
  );
  const [tagsInput, setTagsInput] = useState(
    (document.metadata?.tags ?? []).join(", "),
  );
  const [saving, setSaving] = useState(false);
  const [wrapJson, setWrapJson] = useState(false);
  const [toast, setToast] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const [metadataSnapshot, setMetadataSnapshot] = useState(() =>
    createMetadataSnapshot(document),
  );
  const [isDirty, setIsDirty] = useState(false);
  const retrievalEligible = isRetrievalEligible(document.status);

  const sourceType =
    typeof document.metadata?.source_type === "string"
      ? document.metadata.source_type
      : "notion";

  const fetchStatus = document.last_fetch_status;
  const fetchError = document.last_fetch_error;
  const suggestedNextAction = useMemo(() => {
    if (document.status === "soft_deleted") {
      return "Document is soft-deleted; remove soft deletion to restore retrieval.";
    }
    if (document.status === "missing") {
      if (fetchStatus === 404) {
        return "Check whether the Notion page was moved or deleted.";
      }
      if (fetchStatus === 401 || fetchStatus === 403) {
        return "Check Notion auth/token permissions for this source.";
      }
      return "Verify the source is reachable and re-run ingestion.";
    }
    if (!retrievalEligible) {
      return "Document is not eligible for retrieval; review status and ingestion.";
    }
    return "No action needed.";
  }, [document.status, fetchStatus, retrievalEligible]);

  const normalizedTagResult = useMemo(
    () => normalizeTagInput(tagsInput),
    [tagsInput],
  );
  const normalizedTags = normalizedTagResult.tags;

  useEffect(() => {
    const tagsChanged = !areTagListsEqual(
      normalizedTags,
      metadataSnapshot.tags,
    );
    const dirty =
      docType !== metadataSnapshot.docType ||
      personaType !== metadataSnapshot.personaType ||
      isPublic !== metadataSnapshot.isPublic ||
      tagsChanged;
    setIsDirty(dirty);
  }, [docType, isPublic, metadataSnapshot, normalizedTags, personaType]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleSave = useCallback(async () => {
    if (!isDirty) {
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/admin/documents/update-metadata", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          docId: document.doc_id,
          metadata: {
            source_type: sourceType,
            doc_type: docType || undefined,
            persona_type: personaType || undefined,
            is_public: typeof isPublic === "boolean" ? isPublic : undefined,
            tags: normalizedTags,
          },
        }),
      });

      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as
          | { error?: string }
          | undefined;
        throw new Error(error?.error ?? "Failed to update metadata.");
      }

      const payload = (await response.json()) as {
        document?: RagDocumentRecord;
      };

      setMetadataSnapshot({
        docType,
        personaType,
        isPublic,
        tags: normalizedTags,
      });
      setToast({
        variant: "success",
        message: payload.document
          ? "Metadata saved."
          : "Metadata updated, but no document returned.",
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unexpected error.";
      setToast({ variant: "error", message });
    } finally {
      setSaving(false);
    }
  }, [
    docType,
    document.doc_id,
    isDirty,
    isPublic,
    normalizedTags,
    personaType,
    sourceType,
  ]);

  const handleBackClick = useCallback(() => {
    const navigate = () => router.push("/admin/documents");
    if (!isDirty) {
      void navigate();
      return;
    }

    if (typeof window === "undefined") {
      return;
    }

    const confirmed = window.confirm(
      "You have unsaved metadata changes. Discard changes and go back?",
    );
    if (confirmed) {
      void navigate();
    }
  }, [isDirty, router]);

  const headerMeta = document.last_ingested_at
    ? `Last ingested ${new Date(document.last_ingested_at).toLocaleString()}`
    : undefined;

  const normalizedTagWarnings = [];
  if (normalizedTagResult.hadEmptySegments) {
    normalizedTagWarnings.push("Empty tags were trimmed.");
  }
  if (normalizedTagResult.removedDuplicates) {
    normalizedTagWarnings.push("Duplicate tags were merged.");
  }

  const rawMetadataJson = useMemo(
    () => JSON.stringify(document.metadata ?? {}, null, 2),
    [document.metadata],
  );

  const handleCopyRawMetadata = useCallback(async () => {
    await copyToClipboard(rawMetadataJson);
    setToast({ variant: "success", message: "Raw metadata copied." });
  }, [rawMetadataJson]);

  const lastIngestedText = document.last_ingested_at
    ? `Last ingested ${new Date(document.last_ingested_at).toLocaleString()}`
    : "Not ingested yet";

  const lastSourceUpdateDate = document.last_source_update
    ? new Date(document.last_source_update)
    : null;
  const lastIngestedDate = document.last_ingested_at
    ? new Date(document.last_ingested_at)
    : null;
  const isOutOfSync =
    Boolean(lastIngestedDate) &&
    Boolean(lastSourceUpdateDate) &&
    lastSourceUpdateDate!.getTime() > lastIngestedDate!.getTime();

  const chunkHint =
    document.chunk_count === 0 ? "No chunks ingested yet." : undefined;
  const characterHint =
    typeof document.total_characters === "number" &&
    document.total_characters > 0 &&
    document.total_characters < 200
      ? `Short document (${document.total_characters.toLocaleString()} chars)`
      : undefined;

  const statCards = [
    {
      label: "Chunks",
      value: formatNumber(document.chunk_count),
      meta: chunkHint ? (
        <p className="text-xs text-[var(--ai-text-muted)]">{chunkHint}</p>
      ) : undefined,
    },
    {
      label: "Characters",
      value: formatNumber(document.total_characters),
      meta: characterHint ? (
        <p className="text-xs text-[var(--ai-text-muted)]">{characterHint}</p>
      ) : undefined,
    },
    {
      label: "Last ingested",
      value: document.last_ingested_at
        ? new Date(document.last_ingested_at).toLocaleString()
        : "—",
    },
    {
      label: "Last source update",
      value: document.last_source_update
        ? new Date(document.last_source_update).toLocaleString()
        : "—",
      meta: isOutOfSync ? (
        <StatusPill variant="warning">Out of sync</StatusPill>
      ) : undefined,
    },
  ];

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>
      <AiPageChrome
        headerRecordMap={headerRecordMap}
        headerBlockId={headerBlockId}
        bodyClassName="ai-body"
      >
        <AdminPageShell
          section="ingestion"
          header={{
            overline: "ADMIN · INGESTION",
            title: PAGE_TITLE,
            description:
              "Inspect ingestion history and metadata for a single document.",
            meta: headerMeta,
          }}
        >
          <div className="mb-6 space-y-6">
            <IngestionSubNav />
            {toast ? (
              <div
                className="fixed bottom-6 right-6 z-50 flex max-w-sm animate-in fade-in slide-in-from-bottom-5 duration-200"
                role="status"
                aria-live="polite"
              >
                <div
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-2xl bg-[var(--ai-role-surface-1)] border-[color:var(--ai-role-border-subtle)] text-[var(--ai-text)]",
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      toast.variant === "success"
                        ? "bg-[var(--ai-success)]"
                        : "bg-[var(--ai-error)]",
                    )}
                  />
                  <span className="flex-1 font-medium">{toast.message}</span>
                  <button
                    type="button"
                    onClick={() => setToast(null)}
                    className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full text-[var(--ai-text-muted)] hover:bg-[color:var(--ai-role-surface-hover)] hover:text-[var(--ai-text-strong)] cursor-pointer"
                    aria-label="Dismiss toast"
                  >
                    ×
                  </button>
                </div>
              </div>
            ) : null}
            <Card>
              <CardHeader className="space-y-4 border-b border-[var(--ai-border-muted)] pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-2">
                    <CardTitle>Document</CardTitle>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ai-text-muted)]">
                      <span className="truncate font-mono">
                        {document.doc_id}
                      </span>
                      {document.source_url ? (
                        <a
                          href={document.source_url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Open source"
                          className={cn(
                            "ai-button ai-button-pill flex h-8 w-8 items-center justify-center",
                            buttonVariantStyles.ghost,
                            buttonSizeStyles.icon,
                            "text-[var(--ai-text-muted)] hover:text-[var(--ai-text)]",
                          )}
                        >
                          <FiExternalLink className="h-4 w-4" />
                        </a>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isDirty && (
                      <StatusPill variant="warning">Unsaved changes</StatusPill>
                    )}
                    <Button variant="ghost" size="sm" onClick={handleBackClick}>
                      Back to list
                    </Button>
                    <Button
                      onClick={handleSave}
                      disabled={!isDirty || saving}
                      loading={saving}
                    >
                      Save metadata
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill variant="muted">Source: {sourceType}</StatusPill>
                  <StatusPill variant={getStatusPillVariant(document.status)}>
                    Status: {formatStatusLabel(document.status)}
                  </StatusPill>
                  <StatusPill
                    variant="muted"
                    className={cn(!docType && "border-dashed bg-transparent text-[color:var(--ai-text-muted)] italic opacity-60")}
                  >
                    {docType || "Unset"}
                  </StatusPill>
                  <StatusPill
                    variant="muted"
                    className={cn(!personaType && "border-dashed bg-transparent text-[color:var(--ai-text-muted)] italic opacity-60")}
                  >
                    {personaType || "Unset"}
                  </StatusPill>
                  <StatusPill variant={isPublic ? "success" : "muted"}>
                    {typeof isPublic === "boolean"
                      ? isPublic
                        ? "Public"
                        : "Private"
                      : "Private"}
                  </StatusPill>
                </div>
                <p className="text-xs text-[var(--ai-text-muted)]">
                  {lastIngestedText}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-3">
                    <Label>Source type</Label>
                    <Input value={sourceType} disabled readOnly />
                  </div>
                  <div className="space-y-3">
                    <Label>Doc type</Label>
                    <Select
                      value={docType}
                      onValueChange={(value) => setDocType(value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Unset" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Unset</SelectItem>
                        {DOC_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-[var(--ai-text-muted)]">
                      Doc type signals how this source should be surfaced.
                    </p>
                  </div>
                  <div className="space-y-3">
                    <Label>Persona type</Label>
                    <Select
                      value={personaType}
                      onValueChange={(value) => setPersonaType(value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Unset" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Unset</SelectItem>
                        {PERSONA_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-[var(--ai-text-muted)]">
                      Persona type helps tailor the tone for this document.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <CheckboxChoice
                      label="Public"
                      checked={Boolean(isPublic)}
                      onCheckedChange={(checked) =>
                        setIsPublic(Boolean(checked))
                      }
                    />
                    <p className="text-xs text-[var(--ai-text-muted)]">
                      Controls whether this document is exposed to search and
                      chat responses.
                    </p>
                  </div>
                  <div className="md:col-span-2 space-y-2">
                    <Label>Tags (comma separated)</Label>
                    <Input
                      placeholder="tag-one, tag-two"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                    />
                    <p className="text-xs text-[var(--ai-text-muted)]">
                      Tags keep metadata structured; duplicates and whitespace
                      are adjusted automatically.
                    </p>
                    {normalizedTagWarnings.length ? (
                      <p className="text-xs font-semibold text-[var(--ai-warning-text)]">
                        {normalizedTagWarnings.join(" ")}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      {normalizedTags.map((tag) => (
                        <StatusPill key={tag} variant="muted">
                          {tag}
                        </StatusPill>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Identifiers</CardTitle>
                <CardDescription>
                  Raw and canonical IDs stored for this document.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DocumentIdCell
                  canonicalId={document.doc_id}
                  rawId={
                    document.raw_doc_id ?? document.metadata?.raw_doc_id ?? null
                  }
                  short={false}
                  showRawCopy
                  rawMissingLabel="(not available)"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Retrieval Status</CardTitle>
                <CardDescription>
                  Eligibility and diagnostics for retrieval.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill variant={retrievalEligible ? "success" : "muted"}>
                    Eligible: {retrievalEligible ? "YES" : "NO"}
                  </StatusPill>
                  <StatusPill variant={getStatusPillVariant(document.status)}>
                    Status: {formatStatusLabel(document.status)}
                  </StatusPill>
                  {fetchStatus ? (
                    <StatusPill variant="muted">
                      Fetch status: {fetchStatus}
                    </StatusPill>
                  ) : null}
                </div>
                <div className="text-sm text-[var(--ai-text-muted)]">
                  Reason:{" "}
                  {document.status === "active"
                    ? "Included in retrieval."
                    : document.status === "missing"
                      ? "Excluded (status must be active)."
                      : document.status === "soft_deleted"
                        ? "Excluded (soft-deleted)."
                        : "Excluded (status must be active)."}
                </div>
                {fetchError ? (
                  <div className="text-sm text-[var(--ai-text-muted)]">
                    Last error: {fetchError}
                  </div>
                ) : null}
                <div className="rounded-md border border-[var(--ai-border-muted)] bg-[var(--ai-role-surface-muted)] p-3 text-sm text-[var(--ai-text-muted)]">
                  Suggested next action: {suggestedNextAction}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Lifecycle Timeline</CardTitle>
                <CardDescription>
                  Recent lifecycle events and sync metadata.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Last sync attempt
                  </p>
                  <p>
                    {document.last_sync_attempt_at ? (
                      <ClientSideDate value={document.last_sync_attempt_at} />
                    ) : (
                      "Never"
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Last sync success
                  </p>
                  <p>
                    {document.last_sync_success_at ? (
                      <ClientSideDate value={document.last_sync_success_at} />
                    ) : (
                      "Never"
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Missing detected at
                  </p>
                  <p>
                    {document.missing_detected_at ? (
                      <ClientSideDate value={document.missing_detected_at} />
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Soft deleted at
                  </p>
                  <p>
                    {document.soft_deleted_at ? (
                      <ClientSideDate value={document.soft_deleted_at} />
                    ) : (
                      "—"
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Last fetch status
                  </p>
                  <p>{document.last_fetch_status ?? "—"}</p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    Last fetch error
                  </p>
                  <p
                    className="truncate"
                    title={document.last_fetch_error ?? ""}
                  >
                    {document.last_fetch_error ?? "—"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Stats</CardTitle>
                <CardDescription>
                  Ingestion snapshot for this document.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {statCards.map((stat) => (
                  <StatCard
                    key={stat.label}
                    label={stat.label}
                    value={stat.value}
                    meta={stat.meta}
                    className="h-full"
                  />
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Raw metadata (Debug)</CardTitle>
                <CardDescription>Debug view of stored JSON.</CardDescription>
              </CardHeader>
              <CardContent>
                <details className="group space-y-3 rounded border border-[var(--ai-border-muted)] bg-[var(--ai-role-surface-1)] p-3">
                  <summary className="flex cursor-pointer items-center justify-between text-sm text-[var(--ai-text-muted)]">
                    <span>Show raw metadata</span>
                    <span className="ai-label-overline text-[var(--ai-text-muted)] transition-transform group-open:-rotate-180">
                      ▼
                    </span>
                  </summary>
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopyRawMetadata}
                      >
                        Copy JSON
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setWrapJson((prev) => !prev)}
                      >
                        {wrapJson ? "Disable wrap" : "Wrap lines"}
                      </Button>
                    </div>
                    <div className="max-h-[320px] overflow-auto rounded border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-muted)] p-3 text-xs">
                      <pre
                        className="m-0 font-mono text-[var(--ai-text)]"
                        style={{ whiteSpace: wrapJson ? "pre-wrap" : "pre" }}
                      >
                        {highlightJson(rawMetadataJson)}
                      </pre>
                    </div>
                  </div>
                </details>
              </CardContent>
            </Card>
          </div>
          {/* Floating Sticky Save Banner */}
          {isDirty && (
            <div className="fixed bottom-6 left-1/2 z-40 -translate-x-1/2 w-full max-w-xl px-4 animate-in fade-in slide-in-from-bottom-8 duration-300">
              <div className="flex items-center justify-between gap-4 rounded-full border border-[var(--ai-role-border-subtle)] bg-[var(--ai-role-surface-1)]/90 px-5 py-3 shadow-2xl backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--ai-warning)] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--ai-warning)]"></span>
                  </span>
                  <span className="text-sm font-medium text-[var(--ai-text)]">
                    You have unsaved changes
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (typeof window !== "undefined" && window.confirm("Discard unsaved changes?")) {
                        router.reload();
                      }
                    }}
                    disabled={saving}
                    className="rounded-full text-xs text-[var(--ai-text-muted)]"
                  >
                    Discard
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    loading={saving}
                    size="sm"
                    className="rounded-full text-xs"
                  >
                    Save Changes
                  </Button>
                </div>
              </div>
            </div>
          )}
        </AdminPageShell>
      </AiPageChrome>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<PageProps> = async (
  context,
) => {
  const { id: rawId } = context.params ?? {};
  const docId =
    typeof rawId === "string"
      ? decodeURIComponent(rawId)
      : Array.isArray(rawId)
        ? decodeURIComponent(rawId.join("/"))
        : null;

  if (!docId) {
    return { notFound: true };
  }

  const supabase = getSupabaseAdminClient();
  const headerPromise = loadNotionNavigationHeader();

  const { data, error } = await supabase
    .from("rag_documents")
    .select(
      "doc_id, raw_doc_id, source_url, last_ingested_at, last_source_update, status, last_sync_attempt_at, last_sync_success_at, missing_detected_at, soft_deleted_at, last_fetch_status, last_fetch_error, chunk_count, total_characters, metadata",
    )
    .eq("doc_id", docId)
    .maybeSingle();

  if (error || !data) {
    return { notFound: true };
  }

  const normalized = normalizeRagDocument(data);
  if (!normalized) {
    return { notFound: true };
  }

  const { headerRecordMap, headerBlockId } = await headerPromise;

  return {
    props: {
      document: normalized,
      headerRecordMap,
      headerBlockId,
    },
  };
};
