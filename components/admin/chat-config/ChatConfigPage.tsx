import { AllowlistCard } from "@/components/admin/chat-config/AllowlistCard";
import { CachingCard } from "@/components/admin/chat-config/CachingCard";
import styles from "@/components/admin/chat-config/chat-config.module.css";
import {
  ChatConfigSection,
  CollapsibleSection,
} from "@/components/admin/chat-config/ChatConfigHelpers";
import { CoreBehaviorCard } from "@/components/admin/chat-config/CoreBehaviorCard";
import { GenerationControlsCard } from "@/components/admin/chat-config/GenerationControlsCard";
import { GuardrailCard } from "@/components/admin/chat-config/GuardrailCard";
import { NumericLimitsCard } from "@/components/admin/chat-config/NumericLimitsCard";
import { RagRankingCard } from "@/components/admin/chat-config/RagRankingCard";
import { RawConfigJsonModal } from "@/components/admin/chat-config/RawConfigJsonModal";
import { ResetChangesControl } from "@/components/admin/chat-config/ResetChangesControl";
import { SessionPresetsCard } from "@/components/admin/chat-config/SessionPresetsCard";
import { SummaryPresetsCard } from "@/components/admin/chat-config/SummaryPresetsCard";
import { TelemetryCard } from "@/components/admin/chat-config/TelemetryCard";
import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import { ClientSideDate } from "@/components/ui/client-side-date";
import { useAdminChatConfig } from "@/hooks/use-admin-chat-config";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";
import { cn } from "@/lib/utils";
import {
  type AdminChatConfig,
  type AdminChatRuntimeMeta,
} from "@/types/chat-config";

export function ChatConfigPage({
  adminConfig,
  lastUpdatedAt,
  runtimeMeta,
  pageTitle,
}: {
  adminConfig: AdminChatConfig;
  lastUpdatedAt: string | null;
  runtimeMeta: AdminChatRuntimeMeta;
  pageTitle: string;
}) {
  const copy = useAdminCopy().chatConfig;
  const {
    config,
    updateConfig,
    saveStatus,
    errorMessage,
    cacheRefreshWarning,
    lastSavedAt,
    handleSave,
    isRawModalOpen,
    setIsRawModalOpen,
    isWordWrapEnabled,
    setIsWordWrapEnabled,
    numericLimitErrors,
    isFormBusy,
    isSaveDisabled,
    hasUnsavedChanges,
    changedSections,
    handleReset,
    llmModelOptions,
    updateNumericLimit,
    updateDocTypeWeight,
    updatePersonaWeight,
    toggleAllowlistValue,
    updatePreset,
  } = useAdminChatConfig({ adminConfig, lastUpdatedAt, runtimeMeta });
  const {
    ollamaConfigured,
    lmstudioConfigured,
    localLlmBackendEnv,
    defaultLlmModelId,
    presetResolutions,
  } = runtimeMeta;

  const headerActions = (
    <div className="flex flex-col items-end gap-1.5 text-xs text-[color:var(--text-secondary)]">
      {lastSavedAt && (
        <span>
          {copy.page.lastSaved} <ClientSideDate value={lastSavedAt} />
        </span>
      )}
      <button
        type="button"
        onClick={() => setIsRawModalOpen(true)}
        className="inline-flex min-h-6 cursor-pointer items-center border-0 bg-transparent p-0 underline underline-offset-2 hover:text-[color:var(--text-primary)] focus-ring"
      >
        {copy.page.viewRawJson}
      </button>
    </div>
  );
  const saveButtonDisabled = !hasUnsavedChanges || isSaveDisabled;
  const stickyBarClass = cn(
    styles.stickyBar,
    hasUnsavedChanges ? styles.stickyBarDirty : styles.stickyBarClean,
  );

  return (
    <AdminPageShell
      section="chat-config"
      page={pageTitle}
      header={{
        title: pageTitle,
        subtitle: copy.page.subtitle,
        actions: headerActions,
      }}
      headerExtension={
        <CollapsibleSection label={copy.page.constraintsToggle}>
          <AllowlistCard
            allowlist={config.allowlist}
            llmModelOptions={llmModelOptions}
            ollamaConfigured={ollamaConfigured}
            lmstudioConfigured={lmstudioConfigured}
            localLlmBackendEnv={localLlmBackendEnv}
            defaultLlmModelId={defaultLlmModelId}
            toggleAllowlistValue={toggleAllowlistValue}
            updateConfig={updateConfig}
          />
        </CollapsibleSection>
      }
    >
      <>
        {cacheRefreshWarning && (
          <div role="status" aria-live="polite" className="ai-card">
            <CardContent className="px-4 py-3 ai-text-warning">
              {cacheRefreshWarning}
            </CardContent>
          </div>
        )}
        {errorMessage && (
          <div className={styles.errorCard}>
            <CardContent className="px-4 py-3 text-[color:var(--ai-error)]">
              {errorMessage}
            </CardContent>
          </div>
        )}

        <div className="space-y-6 pb-30 pt-2">
          <ChatConfigSection
            label={copy.page.sections.prompts.label}
            title={copy.page.sections.prompts.title}
            description={copy.page.sections.prompts.description}
          >
            <div className="space-y-5">
              <CoreBehaviorCard config={config} updateConfig={updateConfig} />
              <SummaryPresetsCard
                summaryPresets={config.summaryPresets}
                updateConfig={updateConfig}
              />
              <GuardrailCard config={config} updateConfig={updateConfig} />
            </div>
          </ChatConfigSection>

          <ChatConfigSection
            label={copy.page.sections.modelLimits.label}
            title={copy.page.sections.modelLimits.title}
            description={copy.page.sections.modelLimits.description}
          >
            <div className="space-y-5">
              <NumericLimitsCard
                numericLimits={config.numericLimits}
                numericLimitErrors={numericLimitErrors}
                updateNumericLimit={updateNumericLimit}
              />
              <RagRankingCard
                ragRanking={config.ragRanking}
                updateDocTypeWeight={updateDocTypeWeight}
                updatePersonaWeight={updatePersonaWeight}
              />
              <SessionPresetsCard
                config={config}
                numericLimits={config.numericLimits}
                presets={config.presets}
                updatePreset={updatePreset}
                llmModelOptions={llmModelOptions}
                presetResolutions={presetResolutions}
                ollamaConfigured={ollamaConfigured}
                lmstudioConfigured={lmstudioConfigured}
                localLlmBackendEnv={localLlmBackendEnv}
                defaultLlmModelId={defaultLlmModelId}
              />
            </div>
          </ChatConfigSection>

          <ChatConfigSection
            label={copy.page.sections.orchestration.label}
            title={copy.page.sections.orchestration.title}
            description={copy.page.sections.orchestration.description}
          >
            <div className="space-y-5">
              <TelemetryCard
                telemetry={config.telemetry}
                isFormBusy={isFormBusy}
                updateConfig={updateConfig}
              />
              <CachingCard
                cache={config.cache}
                isFormBusy={isFormBusy}
                updateConfig={updateConfig}
              />
              <GenerationControlsCard
                generation={
                  config.generation ?? { reasoningEffort: "provider-default" }
                }
                isFormBusy={isFormBusy}
                updateConfig={updateConfig}
              />
            </div>
          </ChatConfigSection>
        </div>

        <div className={stickyBarClass}>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-[var(--ai-text-muted)]">
              {hasUnsavedChanges && (
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full bg-[var(--ai-warning)]"
                />
              )}
              <span>
                {hasUnsavedChanges
                  ? copy.saveBar.unsavedChanges
                  : copy.saveBar.allChangesSaved}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ResetChangesControl
                changedSections={changedSections}
                disabled={!hasUnsavedChanges || isFormBusy}
                onReset={handleReset}
              />
              <Button
                type="button"
                onClick={handleSave}
                disabled={saveButtonDisabled}
              >
                {saveStatus === "saving"
                  ? copy.saveBar.saving
                  : copy.saveBar.save}
              </Button>
            </div>
          </div>
        </div>

        <RawConfigJsonModal
          config={config}
          isOpen={isRawModalOpen}
          onClose={() => setIsRawModalOpen(false)}
          isWordWrapEnabled={isWordWrapEnabled}
          onToggleWordWrap={setIsWordWrapEnabled}
        />
      </>
    </AdminPageShell>
  );
}
