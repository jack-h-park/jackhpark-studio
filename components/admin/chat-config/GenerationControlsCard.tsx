import { FiSliders } from "@react-icons/all-files/fi/FiSliders";

import type {
  AdminChatConfig,
  AdminReasoningEffort,
} from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Radiobutton } from "@/components/ui/radiobutton";
import { type AdminCopy } from "@/lib/ui-copy/admin";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

function reasoningEffortOptions(
  efforts: AdminCopy["chatConfig"]["generation"]["efforts"],
): Array<{
  value: AdminReasoningEffort;
  label: string;
  description: string;
}> {
  return [
    { value: "provider-default", ...efforts.providerDefault },
    { value: "none", ...efforts.none },
    { value: "low", ...efforts.low },
    { value: "medium", ...efforts.medium },
    { value: "high", ...efforts.high },
  ];
}

export function GenerationControlsCard({
  generation,
  isFormBusy,
  updateConfig,
}: {
  generation: NonNullable<AdminChatConfig["generation"]>;
  isFormBusy: boolean;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
}) {
  const copy = useAdminCopy().chatConfig.generation;
  const REASONING_EFFORT_OPTIONS = reasoningEffortOptions(copy.efforts);
  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiSliders aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-4">
        <div className="ai-field">
          <Label className="ai-field__label">{copy.reasoningEffort}</Label>
          <div className="space-y-1">
            {REASONING_EFFORT_OPTIONS.map((option) => (
              <Radiobutton
                key={option.value}
                name="generation-reasoning-effort"
                value={option.value}
                label={option.label}
                description={option.description}
                checked={generation.reasoningEffort === option.value}
                disabled={isFormBusy}
                onChange={(value) =>
                  updateConfig((prev) => ({
                    ...prev,
                    generation: {
                      reasoningEffort: value as AdminReasoningEffort,
                    },
                  }))
                }
              />
            ))}
          </div>
          <p className="ai-field__description">
            {copy.scopeIntro} <strong>{copy.scopeInherit}</strong>{" "}
            {copy.scopeOutro}
          </p>
        </div>
      </ChatConfigCardContent>
    </Card>
  );
}
