import { FiAlertCircle } from "@react-icons/all-files/fi/FiAlertCircle";
import { FiShield } from "@react-icons/all-files/fi/FiShield";

import type { LocalLlmBackend } from "@/lib/local-llm/client";
import type { AdminChatConfig } from "@/types/chat-config";
import { AllowlistTile } from "@/components/admin/chat-config/AllowlistTile";
import styles from "@/components/admin/chat-config/chat-config.module.css";
import {
  ChatConfigCardContent,
  ChatConfigCardHeader,
  ConfigBox,
  ToggleRow,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { type AdminLlmModelOption } from "@/hooks/use-admin-chat-config";
import { listEmbeddingModelOptions } from "@/lib/core/embedding-spaces";
import { normalizeLlmModelId } from "@/lib/core/llm-registry";
import { RANKER_LABELS } from "@/lib/shared/chat-labels";
import {
  type EmbeddingModelId,
  type LlmModelId,
  RANKER_DESCRIPTIONS,
  RANKER_OPTIONS,
  type RankerId,
} from "@/lib/shared/models";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

const EMBEDDING_MODEL_OPTIONS = listEmbeddingModelOptions();

type AllowedAllowlistKey = "llmModels" | "embeddingModels" | "rankers";
type AllowedAllowlistValue = LlmModelId | EmbeddingModelId | RankerId;

type AllowlistCardProps = {
  allowlist: AdminChatConfig["allowlist"];
  llmModelOptions: AdminLlmModelOption[];
  ollamaConfigured: boolean;
  lmstudioConfigured: boolean;
  defaultLlmModelId: string;
  localLlmBackendEnv: LocalLlmBackend | null;
  toggleAllowlistValue: (
    key: AllowedAllowlistKey,
    value: AllowedAllowlistValue,
    enable?: boolean,
  ) => void;
  updateConfig: (updater: (prev: AdminChatConfig) => AdminChatConfig) => void;
};

export function AllowlistCard({
  allowlist,
  llmModelOptions,
  ollamaConfigured,
  lmstudioConfigured,
  defaultLlmModelId,
  localLlmBackendEnv,
  toggleAllowlistValue,
  updateConfig,
}: AllowlistCardProps) {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.chatConfig.allowlist;
  const backendCopy = adminCopy.chatConfig.localBackends;
  const normalizedAllowlistIds = allowlist.llmModels
    .map((id) => normalizeLlmModelId(id) ?? id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  const normalizedAllowlistSet = new Set(normalizedAllowlistIds);

  const handleAllowReverseRagChange = (checked: boolean) => {
    updateConfig((prev) => ({
      ...prev,
      allowlist: {
        ...prev.allowlist,
        allowReverseRAG: checked,
      },
    }));
  };

  const handleAllowHydeChange = (checked: boolean) => {
    updateConfig((prev) => ({
      ...prev,
      allowlist: {
        ...prev.allowlist,
        allowHyde: checked,
      },
    }));
  };

  const renderBackendStatus = (label: string, backend: LocalLlmBackend) => {
    const isActive = localLlmBackendEnv === backend;
    return (
      <span className="flex items-center gap-1 ai-helper-text">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            isActive ? styles.statusDotActive : styles.statusDotInactive
          }`}
        />
        <span>{copy.backendStatus(label, isActive)}</span>
      </span>
    );
  };

  const cloudModels = llmModelOptions.filter((option) => !option.isLocal);
  const localModels = llmModelOptions.filter((option) => option.isLocal);

  const renderModelTiles = (options: AdminLlmModelOption[]) => (
    <div className="grid auto-rows-min gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {options.map((option) => {
        const backend = option.isLocal ? option.provider : undefined;
        const backendLabel =
          backend === "ollama"
            ? backendCopy.ollama
            : backend === "lmstudio"
              ? backendCopy.lmstudio
              : undefined;
        const disabledByEnv =
          backend === "ollama"
            ? !ollamaConfigured
            : backend === "lmstudio"
              ? !lmstudioConfigured
              : false;
        const tooltip = disabledByEnv
          ? backendCopy.unavailable(
              backendLabel ?? backendCopy.fallback,
              defaultLlmModelId,
            )
          : undefined;
        const label = (
          <span className="inline-flex items-center gap-1">
            {option.label}
            {option.deprecated && (
              <span className="ai-label-overline ai-label-overline--small text-[color:var(--ai-text-muted)]">
                {copy.legacyBadge}
              </span>
            )}
            {tooltip && (
              <FiAlertCircle
                aria-hidden="true"
                className="text-[color:var(--ai-text-muted)]"
                size={14}
                title={tooltip}
              />
            )}
          </span>
        );
        const isSelected = normalizedAllowlistSet.has(option.id);
        return (
          <AllowlistTile
            key={option.id}
            id={option.id}
            label={label}
            subtitle={option.subtitle ?? option.id}
            description={
              option.deprecated
                ? (tooltip ?? copy.legacyModel(option.id))
                : tooltip
            }
            selected={isSelected}
            disabled={disabledByEnv}
            onClick={() =>
              toggleAllowlistValue("llmModels", option.id, !isSelected)
            }
          />
        );
      })}
    </div>
  );

  return (
    <Card>
      <ChatConfigCardHeader
        icon={<FiShield aria-hidden="true" />}
        title={copy.title}
        description={copy.description}
        status={
          <div className="flex max-w-xs flex-wrap gap-3 ai-helper-text">
            {renderBackendStatus(backendCopy.ollama, "ollama")}
            {renderBackendStatus(backendCopy.lmstudio, "lmstudio")}
          </div>
        }
      />
      <ChatConfigCardContent className="space-y-5">
        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.llmModels.heading}
          </p>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>{copy.llmModels.cloud}</Label>
              {cloudModels.length > 0 ? (
                renderModelTiles(cloudModels)
              ) : (
                <p className="ai-helper-text">{copy.llmModels.cloudEmpty}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label>{copy.llmModels.local}</Label>
              {localModels.length > 0 ? (
                renderModelTiles(localModels)
              ) : (
                <p className="ai-helper-text">{copy.llmModels.localEmpty}</p>
              )}
            </div>
          </div>
          <p className="ai-helper-text">{copy.llmModels.help}</p>
        </ConfigBox>

        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.embeddingModels.heading}
          </p>
          <div className="grid auto-rows-min gap-2 sm:grid-cols-2">
            {EMBEDDING_MODEL_OPTIONS.map((space) => {
              const isSelected = allowlist.embeddingModels.includes(
                space.embeddingSpaceId as EmbeddingModelId,
              );
              return (
                <AllowlistTile
                  key={space.embeddingSpaceId}
                  id={space.embeddingSpaceId}
                  label={space.label}
                  subtitle={space.embeddingSpaceId}
                  description={copy.embeddingModels.enable(space.label)}
                  selected={isSelected}
                  onClick={() =>
                    toggleAllowlistValue(
                      "embeddingModels",
                      space.embeddingSpaceId as EmbeddingModelId,
                      !isSelected,
                    )
                  }
                />
              );
            })}
          </div>
          <p className="ai-helper-text">{copy.embeddingModels.help}</p>
        </ConfigBox>

        <ConfigBox className="space-y-4">
          <p className="ai-label-overline ai-label-overline--muted">
            {copy.rankers.heading}
          </p>
          <div className="grid auto-rows-min gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {RANKER_OPTIONS.map((ranker) => {
              const isSelected = allowlist.rankers.includes(ranker);
              const description = RANKER_DESCRIPTIONS[ranker];
              return (
                <AllowlistTile
                  key={ranker}
                  id={ranker}
                  label={RANKER_LABELS[ranker]}
                  subtitle={description}
                  description={description}
                  selected={isSelected}
                  onClick={() =>
                    toggleAllowlistValue(
                      "rankers",
                      ranker as RankerId,
                      !isSelected,
                    )
                  }
                />
              );
            })}
          </div>
        </ConfigBox>

        <div className="space-y-3">
          <ToggleRow
            label={copy.reverseRag.label}
            description={copy.reverseRag.description}
            control={
              <Switch
                checked={allowlist.allowReverseRAG}
                onCheckedChange={handleAllowReverseRagChange}
              />
            }
          />
          <ToggleRow
            label={copy.hyde.label}
            description={copy.hyde.description}
            control={
              <Switch
                checked={allowlist.allowHyde}
                onCheckedChange={handleAllowHydeChange}
              />
            }
          />
        </div>
      </ChatConfigCardContent>
    </Card>
  );
}
