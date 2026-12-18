import { type JSX, useCallback, useEffect, useRef, useState } from "react";

import styles from "@/components/admin/chat-config/chat-config.module.css";
import { Button } from "@/components/ui/button";
import { type AdminCopy } from "@/lib/ui-copy/admin";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export function describeDiscardedSections(
  sections: string[],
  copy: AdminCopy,
): string {
  return copy.chatConfig.resetChanges.sectionList(sections);
}

/**
 * Reset discards every unsaved edit, so it confirms in place and names the
 * sections that would be lost (guidelines § 5, destructive actions). When the
 * edits add up to no difference, it resets without asking.
 */
export function ResetChangesControl({
  changedSections,
  disabled,
  onReset,
}: {
  changedSections: string[];
  disabled: boolean;
  onReset: () => void;
}): JSX.Element {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.chatConfig.resetChanges;
  const [isAsking, setIsAsking] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement | null>(null);
  const resetRef = useRef<HTMLButtonElement | null>(null);
  const refocusResetRef = useRef(false);
  const isConfirming = isAsking && !disabled && changedSections.length > 0;

  const cancel = useCallback(() => {
    refocusResetRef.current = true;
    setIsAsking(false);
  }, []);

  useEffect(() => {
    if (!isConfirming) {
      // Cancelling returns focus to the control that opened the prompt.
      if (refocusResetRef.current) {
        refocusResetRef.current = false;
        resetRef.current?.focus();
      }
      return;
    }
    keepEditingRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancel();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isConfirming, cancel]);

  if (isConfirming) {
    return (
      <div
        role="group"
        aria-label={copy.confirmAriaLabel}
        className={styles.resetConfirm}
      >
        <p className={styles.resetConfirmText}>
          {copy.confirmPrompt(
            describeDiscardedSections(changedSections, adminCopy),
          )}
        </p>
        <Button
          ref={keepEditingRef}
          variant="ghost"
          type="button"
          onClick={cancel}
        >
          {copy.keepEditing}
        </Button>
        <Button
          variant="outline"
          type="button"
          className={styles.resetConfirmDiscard}
          onClick={() => {
            setIsAsking(false);
            onReset();
          }}
        >
          {copy.discardChanges}
        </Button>
      </div>
    );
  }

  return (
    <Button
      ref={resetRef}
      variant="ghost"
      type="button"
      disabled={disabled}
      onClick={() => {
        if (changedSections.length === 0) {
          onReset();
          return;
        }
        setIsAsking(true);
      }}
    >
      {copy.reset}
    </Button>
  );
}
