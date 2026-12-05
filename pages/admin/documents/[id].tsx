import type { GetServerSideProps } from "next";
import { FiExternalLink } from "@react-icons/all-files/fi/FiExternalLink";
import Head from "next/head";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { DocumentIdCell } from "@/components/admin/rag/DocumentIdCell";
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
  formatCharacterCount,
  formatCount,
  parseTimestamp,
} from "@/lib/admin/format";
import {
  normalizeRagDocument,
  type RagDocumentRecord,
} from "@/lib/admin/rag-documents";
import { copyToClipboard } from "@/lib/clipboard";
import { DOC_TYPE_OPTIONS, PERSONA_TYPE_OPTIONS } from "@/lib/rag/metadata";
import { getSupabaseAdminClient } from "@/lib/supabase-admin";
import { adminTabTitle } from "@/lib/tab-title";
import { adminCopy } from "@/lib/ui-copy/admin";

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

const copy = adminCopy.documents.detail;
const visibilityCopy = adminCopy.documents.visibility;
const PAGE_NAME = copy.page;
const PAGE_TAB_TITLE = adminTabTitle(PAGE_NAME);
const PAGE_QUESTION = copy.subtitle;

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
    return copy.unknownStatus;
  }
  return status.replaceAll("_", " ");
}

function isRetrievalEligible(status: RagDocumentRecord["status"]): boolean {
  return status === "active";
}

type PageProps = {
  document: RagDocumentRecord;
};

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

export default function AdminDocumentDetailPage({ document }: PageProps) {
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
      return copy.nextAction.softDeleted;
    }
    if (document.status === "missing") {
      if (fetchStatus === 404) {
        return copy.nextAction.notionNotFound;
      }
      if (fetchStatus === 401 || fetchStatus === 403) {
        return copy.nextAction.notionAuth;
      }
      return copy.nextAction.unreachable;
    }
    if (!retrievalEligible) {
      return copy.nextAction.notEligible;
    }
    return copy.nextAction.none;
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
        throw new Error(error?.error ?? copy.toast.saveFailed);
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
          ? copy.toast.saved
          : copy.toast.savedWithoutDocument,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : copy.toast.unexpectedError;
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

    const confirmed = window.confirm(copy.confirmLeave);
    if (confirmed) {
      void navigate();
    }
  }, [isDirty, router]);

  const headerMeta = document.last_ingested_at ? (
    <>
      {copy.lastIngestedPrefix}{" "}
      <ClientSideDate value={document.last_ingested_at} />
    </>
  ) : undefined;

  const normalizedTagWarnings = [];
  if (normalizedTagResult.hadEmptySegments) {
    normalizedTagWarnings.push(copy.tagWarnings.emptyTrimmed);
  }
  if (normalizedTagResult.removedDuplicates) {
    normalizedTagWarnings.push(copy.tagWarnings.duplicatesMerged);
  }

  const rawMetadataJson = useMemo(
    () => JSON.stringify(document.metadata ?? {}, null, 2),
    [document.metadata],
  );

  const handleCopyRawMetadata = useCallback(async () => {
    await copyToClipboard(rawMetadataJson);
    setToast({ variant: "success", message: copy.toast.rawCopied });
  }, [rawMetadataJson]);

  const lastIngestedText = document.last_ingested_at ? (
    <>
      {copy.lastIngestedPrefix}{" "}
      <ClientSideDate value={document.last_ingested_at} />
    </>
  ) : (
    copy.notIngested
  );

  const lastSourceUpdateDate = document.last_source_update
    ? parseTimestamp(document.last_source_update)
    : null;
  const lastIngestedDate = document.last_ingested_at
    ? parseTimestamp(document.last_ingested_at)
    : null;
  const isOutOfSync =
    Boolean(lastIngestedDate) &&
    Boolean(lastSourceUpdateDate) &&
    lastSourceUpdateDate!.getTime() > lastIngestedDate!.getTime();

  const chunkHint =
    document.chunk_count === 0 ? copy.stats.noChunks : undefined;
  const characterHint =
    typeof document.total_characters === "number" &&
    document.total_characters > 0 &&
    document.total_characters < 200
      ? copy.stats.shortDocument(
          formatCharacterCount(document.total_characters),
        )
      : undefined;

  const statCards = [
    {
      label: copy.stats.chunks,
      value: formatCount(document.chunk_count),
      meta: chunkHint ? (
        <p className="text-xs text-[var(--ai-text-muted)]">{chunkHint}</p>
      ) : undefined,
    },
    {
      label: copy.stats.characters,
      value: formatCount(document.total_characters),
      meta: characterHint ? (
        <p className="text-xs text-[var(--ai-text-muted)]">{characterHint}</p>
      ) : undefined,
    },
    {
      label: copy.stats.lastIngested,
      value: <ClientSideDate value={document.last_ingested_at} />,
    },
    {
      label: copy.stats.lastSourceUpdate,
      value: <ClientSideDate value={document.last_source_update} />,
      meta: isOutOfSync ? (
        <StatusPill variant="warning">{copy.stats.outOfSync}</StatusPill>
      ) : undefined,
    },
  ];

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
      </Head>
      <AdminPageShell
        section="documents"
        sectionIndex={false}
        page={PAGE_NAME}
        header={{
          title: PAGE_NAME,
          subtitle: PAGE_QUESTION,
          actions: headerMeta,
        }}
      >
        <div className="mb-6 space-y-6">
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
                  aria-label={copy.toast.dismissAriaLabel}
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
                  <CardTitle>{copy.documentCard.title}</CardTitle>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--ai-text-muted)]">
                    <span className="truncate font-mono">
                      {document.doc_id}
                    </span>
                    {document.source_url ? (
                      <a
                        href={document.source_url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={copy.documentCard.openSourceAriaLabel}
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
                    <StatusPill variant="warning">
                      {copy.documentCard.unsavedChanges}
                    </StatusPill>
                  )}
                  <Button variant="ghost" size="sm" onClick={handleBackClick}>
                    {copy.documentCard.backToList}
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={!isDirty || saving}
                    loading={saving}
                  >
                    {copy.documentCard.saveMetadata}
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill variant="muted">
                  {copy.documentCard.sourcePill(sourceType)}
                </StatusPill>
                <StatusPill variant={getStatusPillVariant(document.status)}>
                  {copy.documentCard.statusPill(
                    formatStatusLabel(document.status),
                  )}
                </StatusPill>
                <StatusPill
                  variant="muted"
                  className={cn(
                    !docType &&
                      "border-dashed bg-transparent text-[color:var(--text-tertiary)] italic",
                  )}
                >
                  {docType || copy.documentCard.unset}
                </StatusPill>
                <StatusPill
                  variant="muted"
                  className={cn(
                    !personaType &&
                      "border-dashed bg-transparent text-[color:var(--text-tertiary)] italic",
                  )}
                >
                  {personaType || copy.documentCard.unset}
                </StatusPill>
                <StatusPill variant={isPublic ? "success" : "muted"}>
                  {typeof isPublic === "boolean"
                    ? isPublic
                      ? visibilityCopy.public
                      : visibilityCopy.private
                    : visibilityCopy.private}
                </StatusPill>
              </div>
              <p className="text-xs text-[var(--ai-text-muted)]">
                {lastIngestedText}
              </p>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <Label>{copy.form.sourceType}</Label>
                  <Input value={sourceType} disabled readOnly />
                </div>
                <div className="space-y-3">
                  <Label>{copy.form.docType}</Label>
                  <Select
                    value={docType}
                    onValueChange={(value) => setDocType(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={copy.documentCard.unset} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">
                        {copy.documentCard.unset}
                      </SelectItem>
                      {DOC_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    {copy.form.docTypeHelp}
                  </p>
                </div>
                <div className="space-y-3">
                  <Label>{copy.form.personaType}</Label>
                  <Select
                    value={personaType}
                    onValueChange={(value) => setPersonaType(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={copy.documentCard.unset} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">
                        {copy.documentCard.unset}
                      </SelectItem>
                      {PERSONA_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    {copy.form.personaTypeHelp}
                  </p>
                </div>
                <div className="space-y-1">
                  <CheckboxChoice
                    label={copy.form.public}
                    checked={Boolean(isPublic)}
                    onCheckedChange={(checked) => setIsPublic(Boolean(checked))}
                  />
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    {copy.form.publicHelp}
                  </p>
                </div>
                <div className="md:col-span-2 space-y-2">
                  <Label>{copy.form.tags}</Label>
                  <Input
                    placeholder={copy.form.tagsPlaceholder}
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                  <p className="text-xs text-[var(--ai-text-muted)]">
                    {copy.form.tagsHelp}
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
              <CardTitle>{copy.identifiers.title}</CardTitle>
              <CardDescription>{copy.identifiers.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <DocumentIdCell
                canonicalId={document.doc_id}
                rawId={
                  document.raw_doc_id ?? document.metadata?.raw_doc_id ?? null
                }
                short={false}
                showRawCopy
                rawMissingLabel={adminCopy.documents.idCell.rawMissing}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.retrieval.title}</CardTitle>
              <CardDescription>{copy.retrieval.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill variant={retrievalEligible ? "success" : "muted"}>
                  {copy.retrieval.eligible(retrievalEligible)}
                </StatusPill>
                <StatusPill variant={getStatusPillVariant(document.status)}>
                  {copy.documentCard.statusPill(
                    formatStatusLabel(document.status),
                  )}
                </StatusPill>
                {fetchStatus ? (
                  <StatusPill variant="muted">
                    {copy.retrieval.fetchStatus(fetchStatus)}
                  </StatusPill>
                ) : null}
              </div>
              <div className="text-sm text-[var(--ai-text-muted)]">
                {copy.retrieval.reason(
                  document.status === "active"
                    ? copy.retrieval.reasons.included
                    : document.status === "missing"
                      ? copy.retrieval.reasons.excludedInactive
                      : document.status === "soft_deleted"
                        ? copy.retrieval.reasons.excludedSoftDeleted
                        : copy.retrieval.reasons.excludedInactive,
                )}
              </div>
              {fetchError ? (
                <div className="text-sm text-[var(--ai-text-muted)]">
                  {copy.retrieval.lastError(fetchError)}
                </div>
              ) : null}
              <div className="rounded-md border border-[var(--ai-border-muted)] bg-[var(--ai-role-surface-muted)] p-3 text-sm text-[var(--ai-text-muted)]">
                {copy.retrieval.suggestedNextAction(suggestedNextAction)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.lifecycle.title}</CardTitle>
              <CardDescription>{copy.lifecycle.description}</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 text-sm md:grid-cols-2">
              <div>
                <p className="text-xs text-[var(--ai-text-muted)]">
                  {copy.lifecycle.lastSyncAttempt}
                </p>
                <p>
                  {document.last_sync_attempt_at ? (
                    <ClientSideDate value={document.last_sync_attempt_at} />
                  ) : (
                    copy.lifecycle.never
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ai-text-muted)]">
                  {copy.lifecycle.lastSyncSuccess}
                </p>
                <p>
                  {document.last_sync_success_at ? (
                    <ClientSideDate value={document.last_sync_success_at} />
                  ) : (
                    copy.lifecycle.never
                  )}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--ai-text-muted)]">
                  {copy.lifecycle.missingDetectedAt}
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
                  {copy.lifecycle.softDeletedAt}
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
                  {copy.lifecycle.lastFetchStatus}
                </p>
                <p>{document.last_fetch_status ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--ai-text-muted)]">
                  {copy.lifecycle.lastFetchError}
                </p>
                <p className="truncate" title={document.last_fetch_error ?? ""}>
                  {document.last_fetch_error ?? "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.stats.title}</CardTitle>
              <CardDescription>{copy.stats.description}</CardDescription>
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
              <CardTitle>{copy.rawMetadata.title}</CardTitle>
              <CardDescription>{copy.rawMetadata.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <details className="group space-y-3 rounded border border-[var(--ai-border-muted)] bg-[var(--ai-role-surface-1)] p-3">
                <summary className="flex cursor-pointer items-center justify-between text-sm text-[var(--ai-text-muted)]">
                  <span>{copy.rawMetadata.show}</span>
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
                      {copy.rawMetadata.copyJson}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setWrapJson((prev) => !prev)}
                    >
                      {wrapJson
                        ? copy.rawMetadata.disableWrap
                        : copy.rawMetadata.wrapLines}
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
                  {copy.saveBanner.message}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (
                      typeof window !== "undefined" &&
                      window.confirm(copy.confirmDiscard)
                    ) {
                      router.reload();
                    }
                  }}
                  disabled={saving}
                  className="rounded-full text-xs text-[var(--ai-text-muted)]"
                >
                  {copy.saveBanner.discard}
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  loading={saving}
                  size="sm"
                  className="rounded-full text-xs"
                >
                  {copy.saveBanner.save}
                </Button>
              </div>
            </div>
          </div>
        )}
      </AdminPageShell>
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

  return {
    props: {
      document: normalized,
    },
  };
};
