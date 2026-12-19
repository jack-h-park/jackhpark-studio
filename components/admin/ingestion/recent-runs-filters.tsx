import type { ChangeEvent, JSX } from "react";

import type { IngestionType, RunStatus } from "@/lib/admin/ingestion-runs";
import { CheckboxChoice } from "@/components/ui/checkbox";
import { FilterBar, type FilterBarItem } from "@/components/ui/filter-bar";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  ALL_FILTER_VALUE,
  getEmbeddingFilterLabel,
  getIngestionTypeLabel,
  getStatusLabel,
} from "@/lib/admin/recent-runs-filters";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export type RecentRunsFiltersProps = {
  statusFilter: RunStatus | typeof ALL_FILTER_VALUE;
  ingestionTypeFilter: IngestionType | typeof ALL_FILTER_VALUE;
  sourceFilter: string | typeof ALL_FILTER_VALUE;
  embeddingProviderFilter: string | typeof ALL_FILTER_VALUE;
  startedFromFilter: string;
  startedToFilter: string;
  hideSkipped: boolean;
  isLoading: boolean;
  canReset: boolean;
  statusOptions: RunStatus[];
  ingestionTypeOptions: IngestionType[];
  sourceOptions: string[];
  embeddingProviderOptions: string[];
  onStatusChange: (next: RunStatus | typeof ALL_FILTER_VALUE) => void;
  onIngestionTypeChange: (
    next: IngestionType | typeof ALL_FILTER_VALUE,
  ) => void;
  onSourceChange: (next: string | typeof ALL_FILTER_VALUE) => void;
  onEmbeddingProviderChange: (next: string | typeof ALL_FILTER_VALUE) => void;
  onStartedFromChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onStartedToChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onHideSkippedChange: (nextHideSkipped: boolean) => void;
  onResetFilters: () => void;
  activeFilterCount?: number;
  className?: string;
};

export function RecentRunsFilters({
  statusFilter,
  ingestionTypeFilter,
  sourceFilter,
  embeddingProviderFilter,
  startedFromFilter,
  startedToFilter,
  hideSkipped,
  isLoading,
  canReset,
  statusOptions,
  ingestionTypeOptions,
  sourceOptions,
  embeddingProviderOptions,
  onStatusChange,
  onIngestionTypeChange,
  onSourceChange,
  onEmbeddingProviderChange,
  onStartedFromChange,
  onStartedToChange,
  onHideSkippedChange,
  onResetFilters,
  activeFilterCount,
  className,
}: RecentRunsFiltersProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.ingestion.recentRuns.filters;
  const filterItems: FilterBarItem[] = [
    {
      id: "recent-status-filter",
      htmlFor: "recent-status-filter",
      label: copy.status.label,
      control: (
        <Select
          value={statusFilter}
          onValueChange={(value) =>
            onStatusChange(value as RunStatus | typeof ALL_FILTER_VALUE)
          }
        >
          <SelectTrigger
            id="recent-status-filter"
            aria-label={copy.status.ariaLabel}
          />
          <SelectContent>
            <SelectItem value={ALL_FILTER_VALUE}>{copy.status.all}</SelectItem>
            {statusOptions.map((status) => (
              <SelectItem key={status} value={status}>
                {getStatusLabel(status, adminCopy)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      id: "recent-type-filter",
      htmlFor: "recent-type-filter",
      label: copy.type.label,
      control: (
        <Select
          value={ingestionTypeFilter}
          onValueChange={(value) =>
            onIngestionTypeChange(
              value as IngestionType | typeof ALL_FILTER_VALUE,
            )
          }
        >
          <SelectTrigger
            id="recent-type-filter"
            aria-label={copy.type.ariaLabel}
          />
          <SelectContent>
            <SelectItem value={ALL_FILTER_VALUE}>{copy.type.all}</SelectItem>
            {ingestionTypeOptions.map((type) => (
              <SelectItem key={type} value={type}>
                {getIngestionTypeLabel(type, adminCopy)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      id: "recent-source-filter",
      htmlFor: "recent-source-filter",
      label: copy.source.label,
      control: (
        <Select
          value={sourceFilter}
          onValueChange={(value) => onSourceChange(value)}
        >
          <SelectTrigger
            id="recent-source-filter"
            aria-label={copy.source.ariaLabel}
          />
          <SelectContent>
            <SelectItem value={ALL_FILTER_VALUE}>{copy.source.all}</SelectItem>
            {sourceOptions.map((source) => (
              <SelectItem key={source} value={source}>
                {source}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      id: "recent-embedding-filter",
      htmlFor: "recent-embedding-filter",
      label: copy.embedding.label,
      control: (
        <Select
          value={embeddingProviderFilter}
          onValueChange={(value) => onEmbeddingProviderChange(value)}
        >
          <SelectTrigger
            id="recent-embedding-filter"
            aria-label={copy.embedding.ariaLabel}
          />
          <SelectContent>
            <SelectItem value={ALL_FILTER_VALUE}>
              {copy.embedding.all}
            </SelectItem>
            {embeddingProviderOptions.map((provider) => (
              <SelectItem key={provider} value={provider}>
                {getEmbeddingFilterLabel(provider, adminCopy)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      id: "recent-started-from",
      htmlFor: "recent-started-from",
      label: copy.startedAfter,
      control: (
        <Input
          id="recent-started-from"
          type="date"
          value={startedFromFilter}
          max={
            startedToFilter && startedToFilter.length > 0
              ? startedToFilter
              : undefined
          }
          onChange={onStartedFromChange}
        />
      ),
    },
    {
      id: "recent-started-to",
      htmlFor: "recent-started-to",
      label: copy.startedBefore,
      control: (
        <Input
          id="recent-started-to"
          type="date"
          value={startedToFilter}
          min={
            startedFromFilter && startedFromFilter.length > 0
              ? startedFromFilter
              : undefined
          }
          onChange={onStartedToChange}
        />
      ),
    },
  ];

  return (
    <FilterBar
      items={filterItems}
      layout="inline"
      className={className}
      itemClassName="flex flex-col gap-1"
      labelSize="xs"
      labelClassName="text-[color:var(--ai-text-muted)]"
      onReset={onResetFilters}
      canReset={canReset}
      resetLabel={copy.reset}
      activeFilterCount={activeFilterCount}
      actions={
        <CheckboxChoice
          className="select-none"
          label={copy.hideSkipped}
          checked={hideSkipped}
          onCheckedChange={onHideSkippedChange}
          disabled={isLoading}
        />
      }
    />
  );
}
