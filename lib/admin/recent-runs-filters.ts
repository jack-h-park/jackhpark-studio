import type { IngestionType, RunStatus } from "@/lib/admin/ingestion-runs";
import type { AdminCopy } from "@/lib/ui-copy/admin";
import {
  DEFAULT_EMBEDDING_SPACE_ID,
  type EmbeddingSpace,
  findEmbeddingSpace,
  listEmbeddingModelOptions,
} from "@/lib/core/embedding-spaces";

export const EMBEDDING_MODEL_OPTIONS = listEmbeddingModelOptions();
const EMBEDDING_MODEL_OPTION_MAP = new Map<string, EmbeddingSpace>(
  EMBEDDING_MODEL_OPTIONS.map((option) => [option.embeddingSpaceId, option]),
);

export const DEFAULT_MANUAL_EMBEDDING_SPACE_ID =
  EMBEDDING_MODEL_OPTION_MAP.get(DEFAULT_EMBEDDING_SPACE_ID)
    ?.embeddingSpaceId ?? DEFAULT_EMBEDDING_SPACE_ID;

export const UNKNOWN_EMBEDDING_FILTER_VALUE = "__unknown_embedding__";
export const ALL_FILTER_VALUE = "all";

export function getStatusLabel(status: RunStatus, copy: AdminCopy): string {
  const labels: Record<RunStatus, string> = {
    in_progress: copy.ingestion.runStatus.inProgress,
    success: copy.ingestion.runStatus.success,
    completed_with_errors: copy.ingestion.runStatus.completedWithErrors,
    failed: copy.ingestion.runStatus.failed,
  };
  return labels[status] ?? status;
}

export function getIngestionTypeLabel(
  type: IngestionType,
  copy: AdminCopy,
): string {
  const labels: Record<IngestionType, string> = {
    full: copy.ingestion.syncStrategy.ingestionType.full,
    partial: copy.ingestion.syncStrategy.ingestionType.partial,
  };
  return labels[type] ?? type;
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
  copy: AdminCopy,
): string {
  if (!value) {
    return copy.ingestion.runEmbedding.unknownModel;
  }
  const option = getEmbeddingSpaceOption(value);
  return option?.label ?? value;
}

export function getEmbeddingFilterLabel(
  value: string,
  copy: AdminCopy,
): string {
  if (value === UNKNOWN_EMBEDDING_FILTER_VALUE) {
    return copy.ingestion.runEmbedding.unknown;
  }
  return formatEmbeddingSpaceLabel(value, copy);
}
