import type { AdminChatConfig } from "@/types/chat-config";
import { adminCopy } from "@/lib/ui-copy/admin";

const sections = adminCopy.chatConfig.changeSections;

/**
 * Owner-facing names for each part of the chat configuration, matching the
 * card titles on the page, so a Reset confirmation can name what is lost.
 * Keys that share a card share a label; labels appear in page order.
 */
const SECTION_LABELS: Record<keyof AdminChatConfig, string> = {
  allowlist: sections.allowlist,
  baseSystemPrompt: sections.coreBehavior,
  baseSystemPromptSummary: sections.coreBehavior,
  summaryPresets: sections.summaryPresets,
  guardrails: sections.guardrails,
  numericLimits: sections.numericLimits,
  ragRanking: sections.ragRanking,
  presets: sections.sessionPresets,
  hydeMode: sections.retrievalModes,
  rewriteMode: sections.retrievalModes,
  ragMultiQueryMode: sections.retrievalModes,
  ragMultiQueryMaxQueries: sections.retrievalModes,
  telemetry: sections.telemetry,
  cache: sections.caching,
  generation: sections.generation,
};

const SECTION_ORDER = [...new Set(Object.values(SECTION_LABELS))];

/**
 * The sections whose values differ between the saved and the edited config.
 * An empty list means nothing would be lost, even when the objects differ by
 * identity (an edit that was typed and then undone).
 */
export function listChangedConfigSections(
  saved: AdminChatConfig,
  current: AdminChatConfig,
): string[] {
  const keys = new Set([...Object.keys(saved), ...Object.keys(current)]) as Set<
    keyof AdminChatConfig
  >;
  const changed = new Set<string>();
  for (const key of keys) {
    if (stableStringify(saved[key]) !== stableStringify(current[key])) {
      changed.add(SECTION_LABELS[key] ?? String(key));
    }
  }
  return [...changed].toSorted(
    (a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b),
  );
}

function orderOf(label: string): number {
  const index = SECTION_ORDER.indexOf(label);
  return index === -1 ? SECTION_ORDER.length : index;
}

function stableStringify(value: unknown): string {
  return (
    JSON.stringify(value, (_key, inner: unknown) => {
      if (inner && typeof inner === "object" && !Array.isArray(inner)) {
        return Object.fromEntries(
          Object.entries(inner as Record<string, unknown>).toSorted(
            ([a], [b]) => a.localeCompare(b),
          ),
        );
      }
      return inner;
    }) ?? "undefined"
  );
}
