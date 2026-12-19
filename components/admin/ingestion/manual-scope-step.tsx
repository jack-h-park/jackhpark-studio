import type { JSX } from "react";

import type { ManualIngestionHookState } from "@/hooks/useManualIngestion";
import { WorkflowStep } from "@/components/admin/workflow";
import { IngestionSourceToggle } from "@/components/ingestion/IngestionSourceToggle";
import { SelectableTile } from "@/components/shared/selectable-tile";
import { CheckboxChoice } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TabPanel } from "@/components/ui/tabs";
import { cn } from "@/components/ui/utils";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import manualStyles from "./ManualIngestionPanel.module.css";

const manualNotionDescriptionId = "manual-notion-input-description";
const manualUrlDescriptionId = "manual-url-input-description";
const manualScopeHeadingId = "manual-ingestion-scope-heading";
const manualScopePagesSubheadingId = "manual-ingestion-pages-heading";
const manualUrlScopeSubheadingId = "manual-ingestion-url-heading";

export type ManualScopeStepProps = {
  ingestion: ManualIngestionHookState;
};

export function ManualScopeStep({
  ingestion,
}: ManualScopeStepProps): JSX.Element {
  const adminCopy = useAdminCopy();
  const sourceCopy = adminCopy.ingestion.workflow.source;
  const copy = adminCopy.ingestion.workflow.scope;
  const handleModeChange = (tabId: string) => {
    if (tabId === "notion_page" || tabId === "url") {
      ingestion.setMode(tabId);
    }
  };
  const isPageSelectionLocked = ingestion.ingestionScope !== "selected";
  const isPageNotionInputDisabled =
    ingestion.isRunning || isPageSelectionLocked;
  const pageInputGroupStateClass = isPageSelectionLocked
    ? manualStyles.pageInputGroupLocked
    : ingestion.ingestionScope === "selected"
      ? manualStyles.pageInputGroupActive
      : manualStyles.pageInputGroupInactive;

  return (
    <>
      <WorkflowStep
        title={sourceCopy.title}
        hint={
          ingestion.mode === "notion_page"
            ? sourceCopy.notionHint
            : sourceCopy.urlHint
        }
        rightSlot={
          <div className={manualStyles.sourceToggleWrap}>
            <IngestionSourceToggle
              value={ingestion.mode}
              onChange={handleModeChange}
              disabled={ingestion.isRunning}
              size="md"
              className={manualStyles.sourceToggleControl}
            />
          </div>
        }
      />
      <WorkflowStep
        title={copy.title}
        titleId={manualScopeHeadingId}
        hint={ingestion.mode === "notion_page" ? copy.notionHint : copy.urlHint}
        hintId={
          ingestion.mode === "notion_page"
            ? manualScopePagesSubheadingId
            : manualUrlScopeSubheadingId
        }
      >
        <div
          className={cn(
            "flex flex-col gap-0",
            manualStyles.tabRail,
            manualStyles.scopeContainer,
            manualStyles.sourceCard,
          )}
        >
          <TabPanel
            tabId="notion_page"
            activeTabId={ingestion.mode}
            className={cn(
              "ai-tab-panel space-y-4 pt-2 pb-2",
              manualStyles.scopeTabPanel,
            )}
          >
            <div className="space-y-4">
              <div
                className={cn(
                  "grid gap-3 sm:grid-cols-2",
                  manualStyles.chipGrid,
                )}
                role="radiogroup"
                aria-labelledby={`${manualScopeHeadingId} ${manualScopePagesSubheadingId}`}
              >
                <SelectableTile
                  name="manual-ingestion-scope"
                  value="workspace"
                  label={copy.workspace.label}
                  description={copy.workspace.description}
                  checked={ingestion.ingestionScope === "workspace"}
                  disabled={ingestion.isRunning}
                  onChange={ingestion.setIngestionScope}
                />
                <SelectableTile
                  name="manual-ingestion-scope"
                  value="selected"
                  label={copy.selected.label}
                  description={copy.selected.description}
                  checked={ingestion.ingestionScope === "selected"}
                  disabled={ingestion.isRunning}
                  onChange={ingestion.setIngestionScope}
                />
              </div>
              <div
                className={cn(
                  "space-y-2",
                  manualStyles.pageInputGroup,
                  pageInputGroupStateClass,
                )}
                aria-disabled={isPageSelectionLocked}
                aria-labelledby={`${manualScopeHeadingId} ${manualScopePagesSubheadingId}`}
              >
                <div className="flex flex-col gap-1">
                  <Label
                    htmlFor="manual-notion-input"
                    className="text-sm text-[color:var(--ai-text-muted)]"
                  >
                    {copy.pageInputLabel}
                  </Label>
                  {isPageSelectionLocked ? (
                    <p className={manualStyles.lockedHelperText}>
                      {copy.pageInputLocked}
                    </p>
                  ) : null}
                </div>
                <div
                  className={cn(
                    manualStyles.pageInputControl,
                    isPageSelectionLocked &&
                      manualStyles.pageInputControlLocked,
                  )}
                >
                  <Input
                    id="manual-notion-input"
                    type="text"
                    placeholder={copy.pageInputPlaceholder}
                    value={ingestion.notionInput}
                    onChange={(event) =>
                      ingestion.setNotionInput(event.target.value)
                    }
                    disabled={isPageNotionInputDisabled}
                    tabIndex={isPageSelectionLocked ? -1 : undefined}
                    aria-describedby={manualNotionDescriptionId}
                  />
                </div>
                <p id={manualNotionDescriptionId} className="ai-meta-text">
                  {copy.pageInputHelp}
                </p>
              </div>
              {ingestion.ingestionScope === "selected" ? (
                <div className="pt-2">
                  <CheckboxChoice
                    className="select-none"
                    layout="stacked"
                    label={copy.includeLinked.label}
                    description={copy.includeLinked.description}
                    checked={ingestion.includeLinkedPages}
                    onCheckedChange={ingestion.setIncludeLinkedPages}
                    disabled={ingestion.isRunning}
                  />
                </div>
              ) : (
                <p className="ai-meta-text text-sm">
                  {copy.includeLinkedNoEffect}
                </p>
              )}
            </div>
          </TabPanel>

          <TabPanel
            tabId="url"
            activeTabId={ingestion.mode}
            className={cn(
              "ai-tab-panel space-y-2 pt-4 pb-5",
              manualStyles.scopeTabPanel,
            )}
          >
            <div className="space-y-3">
              <div
                className={cn("space-y-2", manualStyles.pageInputGroup)}
                aria-labelledby={`${manualScopeHeadingId} ${manualUrlScopeSubheadingId}`}
              >
                <Label
                  htmlFor="manual-url-input"
                  className="text-sm text-[color:var(--ai-text-muted)]"
                >
                  {copy.urlInputLabel}
                </Label>
                <Input
                  id="manual-url-input"
                  type="url"
                  placeholder={copy.urlInputPlaceholder}
                  value={ingestion.urlInput}
                  onChange={(event) =>
                    ingestion.setUrlInput(event.target.value)
                  }
                  disabled={ingestion.isRunning}
                  aria-describedby={manualUrlDescriptionId}
                />
                <p id={manualUrlDescriptionId} className="ai-meta-text">
                  {copy.urlInputHelp}
                </p>
              </div>
            </div>
          </TabPanel>
        </div>
      </WorkflowStep>
    </>
  );
}
