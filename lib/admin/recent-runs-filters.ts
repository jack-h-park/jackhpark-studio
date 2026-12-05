import type { IngestionType, RunStatus } from "@/lib/admin/ingestion-runs";
import {
  DEFAULT_EMBEDDING_SPACE_ID,
  type EmbeddingSpace,
  findEmbeddingSpace,
  listEmbeddingModelOptions,
} from "@/lib/core/embedding-spaces";
import { adminCopy } from "@/lib/ui-copy/admin";

const runStatusCopy = adminCopy.ingestion.runStatus;
const ingestionTypeCopy = adminCopy.ingestion.syncStrategy.ingestionType;
const embeddingCopy = adminCopy.ingestion.runEmbedding;

export const EMBEDDING_MODEL_OPTIONS = listEmbeddingModelOptions();
const EMBEDDING_MODEL_OPTION_MAP = new Map<string, EmbeddingSpace>(
  EMBEDDING_MODEL_OPTIONS.map((option) => [option.embeddingSpaceId, option]),
);

export const DEFAULT_MANUAL_EMBEDDING_SPACE_ID =
  EMBEDDING_MODEL_OPTION_MAP.get(DEFAULT_EMBEDDING_SPACE_ID)
    ?.embeddingSpaceId ?? DEFAULT_EMBEDDING_SPACE_ID;

export const UNKNOWN_EMBEDDING_FILTER_VALUE = "__unknown_embedding__";
export const ALL_FILTER_VALUE = "all";

const STATUS_LABELS: Record<RunStatus, string> = {
  in_progress: runStatusCopy.inProgress,
  success: runStatusCopy.success,
  completed_with_errors: runStatusCopy.completedWithErrors,
  failed: runStatusCopy.failed,
};

const INGESTION_TYPE_LABELS: Record<IngestionType, string> = {
  full: ingestionTypeCopy.full,
  partial: ingestionTypeCopy.partial,
};

export function getStatusLabel(status: RunStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function getIngestionTypeLabel(type: IngestionType): string {
  return INGESTION_TYPE_LABELS[type] ?? type;
}

export function getEmbeddingSpaceOption(
  value: string | null | undefined,
): EmbeddingSpace | null {
  if (!value) {
    return null;
  }
  return EMBEDDING_MODEL_OPTION_MAP.get(value) ?? findEmbeddingSpace(value);
}

export function formatEmbeddingSpaceLabel(
  value: string | null | undefined,
): string {
  if (!value) {
    return embeddingCopy.unknownModel;
  }
  const option = getEmbeddingSpaceOption(value);
  return option?.label ?? value;
}

export function getEmbeddingFilterLabel(value: string): string {
  if (value === UNKNOWN_EMBEDDING_FILTER_VALUE) {
    return embeddingCopy.unknown;
  }
  return formatEmbeddingSpaceLabel(value);
}
