import { type JSX, useCallback, useEffect, useRef, useState } from "react";

import styles from "@/components/admin/chat-config/chat-config.module.css";
import { Button } from "@/components/ui/button";

export function describeDiscardedSections(sections: string[]): string {
  if (sections.length <= 1) {
    return sections.join("");
  }
  if (sections.length === 2) {
    return `${sections[0]} and ${sections[1]}`;
  }
  return `${sections.slice(0, -1).join(", ")} and ${sections.at(-1)}`;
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
        aria-label="Confirm reset"
        className={styles.resetConfirm}
      >
        <p className={styles.resetConfirmText}>
          {`Discard unsaved changes to ${describeDiscardedSections(changedSections)}? This can't be undone.`}
        </p>
        <Button
          ref={keepEditingRef}
          variant="ghost"
          type="button"
          onClick={cancel}
        >
          Keep editing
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
          Discard changes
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
      Reset
    </Button>
  );
}
