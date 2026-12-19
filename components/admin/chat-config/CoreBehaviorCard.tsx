import { FiSettings } from "@react-icons/all-files/fi/FiSettings";

import type { AdminChatConfig } from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
  ConfigBox,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export type CoreBehaviorCardProps = {
  config: AdminChatConfig;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function CoreBehaviorCard({
  config,
  updateConfig,
}: CoreBehaviorCardProps) {
  const copy = useAdminCopy().chatConfig.coreBehavior;
  const handleBaseSummaryChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      baseSystemPromptSummary: nextValue,
    }));
  };

  const handleBaseSystemPromptChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      baseSystemPrompt: nextValue,
    }));
  };

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiSettings aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-5">
        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.rulesHeading}
          </p>
          <div className="space-y-5">
            <div className="ai-field">
              <Label htmlFor="coreSummary" className="ai-field__label">
                {copy.summary.label}
              </Label>
              <Textarea
                id="coreSummary"
                aria-describedby="core-summary-description"
                value={config.baseSystemPromptSummary ?? ""}
                onChange={(event) =>
                  handleBaseSummaryChange(event.target.value)
                }
                rows={3}
                className="w-full max-w-none"
              />
              <p
                id="core-summary-description"
                className="ai-field__description"
              >
                {copy.summary.description}
              </p>
            </div>
            <div className="ai-field">
              <Label htmlFor="baseSystemPrompt" className="ai-field__label">
                {copy.systemPrompt.label}
              </Label>
              <Textarea
                id="baseSystemPrompt"
                value={config.baseSystemPrompt ?? ""}
                onChange={(event) =>
                  handleBaseSystemPromptChange(event.target.value)
                }
                rows={4}
                className="w-full max-w-none"
              />
            </div>
          </div>
        </ConfigBox>
      </ChatConfigCardContent>
    </Card>
  );
}
