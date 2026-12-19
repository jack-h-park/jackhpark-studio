import { FiAlertTriangle } from "@react-icons/all-files/fi/FiAlertTriangle";

import type { AdminChatConfig } from "@/types/chat-config";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
  ConfigBox,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

function arrayToText(list: string[]) {
  return list.join("\n");
}

function textToArray(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export type GuardrailCardProps = {
  config: AdminChatConfig;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function GuardrailCard({ config, updateConfig }: GuardrailCardProps) {
  const copy = useAdminCopy().chatConfig.guardrails;
  const handleChitchatKeywordsChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      guardrails: {
        ...prev.guardrails,
        chitchatKeywords: textToArray(nextValue),
      },
    }));
  };

  const handleFallbackChitchatChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      guardrails: {
        ...prev.guardrails,
        fallbackChitchat: nextValue,
      },
    }));
  };

  const handleFallbackCommandChange = (nextValue: string) => {
    updateConfig((prev) => ({
      ...prev,
      guardrails: {
        ...prev.guardrails,
        fallbackCommand: nextValue,
      },
    }));
  };

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiAlertTriangle aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
      />
      <ChatConfigCardContent className="space-y-5">
        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.detectionHeading}
          </p>
          <Field
            id="guardrailKeywords"
            label={copy.keywords.label}
            description={copy.keywords.description}
          >
            <Textarea
              rows={3}
              value={arrayToText(config.guardrails.chitchatKeywords)}
              onChange={(event) =>
                handleChitchatKeywordsChange(event.target.value)
              }
              className="w-full max-w-none"
            />
          </Field>
        </ConfigBox>
        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.fallbackHeading}
          </p>
          <div className="ai-field">
            <Label
              htmlFor="guardrailFallbackChitchat"
              className="ai-field__label"
            >
              {copy.chitchatFallback.label}
            </Label>
            <Textarea
              id="guardrailFallbackChitchat"
              aria-describedby="guardrail-fallback-chitchat-description"
              value={config.guardrails.fallbackChitchat}
              onChange={(event) =>
                handleFallbackChitchatChange(event.target.value)
              }
              rows={3}
              className="w-full max-w-none"
            />
            <p
              id="guardrail-fallback-chitchat-description"
              className="ai-field__description"
            >
              {copy.chitchatFallback.description}
            </p>
          </div>
          <div className="ai-field">
            <Label
              htmlFor="guardrailFallbackCommand"
              className="ai-field__label"
            >
              {copy.commandFallback.label}
            </Label>
            <Textarea
              id="guardrailFallbackCommand"
              aria-describedby="guardrail-fallback-command-description"
              value={config.guardrails.fallbackCommand}
              onChange={(event) =>
                handleFallbackCommandChange(event.target.value)
              }
              rows={3}
              className="w-full max-w-none"
            />
            <p
              id="guardrail-fallback-command-description"
              className="ai-meta-text"
            >
              {copy.commandFallback.description}
            </p>
          </div>
        </ConfigBox>
      </ChatConfigCardContent>
    </Card>
  );
}
