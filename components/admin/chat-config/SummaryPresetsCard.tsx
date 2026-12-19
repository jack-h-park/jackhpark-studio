import { FiBookOpen } from "@react-icons/all-files/fi/FiBookOpen";

import type { AdminChatConfig } from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { GridPanel } from "@/components/ui/grid-panel";
import { Input } from "@/components/ui/input";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

type SummaryPresetLevel = keyof AdminChatConfig["summaryPresets"];
const summaryLevelOptions: SummaryPresetLevel[] = ["low", "medium", "high"];

export type SummaryPresetsCardProps = {
  summaryPresets: AdminChatConfig["summaryPresets"];
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function SummaryPresetsCard({
  summaryPresets,
  updateConfig,
}: SummaryPresetsCardProps) {
  const copy = useAdminCopy().chatConfig.summaryPresets;
  const summaryGridColumnHeaderClass =
    "t-eyebrow text-[color:var(--ai-text-strong)]";
  const summaryGridValueClass = "flex flex-col gap-1";
  const handleSummaryPresetChange = (
    level: SummaryPresetLevel,
    nextValue: number,
  ) => {
    const normalized = Number.isFinite(nextValue) ? nextValue : 1;
    const everyN = normalized > 0 ? normalized : 1;
    updateConfig((prev) => ({
      ...prev,
      summaryPresets: {
        ...prev.summaryPresets,
        [level]: {
          every_n_turns: everyN,
        },
      },
    }));
  };

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiBookOpen aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-4">
        <GridPanel className="gap-4 rounded-2xl border border-[var(--ai-role-border-muted)] bg-[var(--ai-role-surface-1)] px-4 py-4">
          <div className="grid grid-cols-[minmax(150px,1fr)_repeat(3,minmax(0,1fr))] gap-3 items-center">
            <div className={summaryGridColumnHeaderClass}>
              {copy.levelColumn}
            </div>
            {summaryLevelOptions.map((level) => (
              <div
                key={`summary-header-${level}`}
                className={summaryGridColumnHeaderClass}
              >
                {copy.levels[level]}
              </div>
            ))}
            <div className="ai-label-emphasis">{copy.everyNTurns}</div>
            {summaryLevelOptions.map((level) => (
              <div key={`summary-${level}`} className={summaryGridValueClass}>
                <Input
                  id={`summary-${level}`}
                  type="number"
                  min={1}
                  aria-label={copy.everyNTurnsAriaLabel(level)}
                  value={summaryPresets[level].every_n_turns}
                  onChange={(event) =>
                    handleSummaryPresetChange(level, Number(event.target.value))
                  }
                />
                <span className="ai-helper-text">{copy.turnsUnit}</span>
              </div>
            ))}
          </div>
        </GridPanel>
      </ChatConfigCardContent>
    </Card>
  );
}
