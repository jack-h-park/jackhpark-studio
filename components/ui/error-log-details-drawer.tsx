"use client";

import { useEffect } from "react";

import type { ErrorLogEntry } from "@/lib/admin/ingestion-runs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorLogList } from "@/components/ui/error-log-list";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import styles from "./error-log-details-drawer.module.css";

type ErrorLogDetailsDrawerProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  logs: ErrorLogEntry[];
  runId?: string;
};

export function ErrorLogDetailsDrawer({
  open,
  onOpenChange,
  logs,
  runId,
}: ErrorLogDetailsDrawerProps) {
  const copy = useAdminCopy().ingestion.errorLog;
  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollBarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    document.body.style.overflow = "hidden";
    if (scrollBarWidth > 0) {
      document.body.style.paddingRight = `${scrollBarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  const title = runId ? copy.titleForRun(runId) : copy.title;

  return (
    <>
      <div
        className={`${styles.overlay} ${open ? styles.overlayVisible : ""}`}
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        className={`${styles.drawer} ${open ? styles.drawerVisible : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={copy.dialogLabel}
      >
        <div className={styles.panel}>
          <Card surface="surface-2" className={styles.inner}>
            <div className={styles.header}>
              <div>
                <h2 className="text-sm font-semibold text-[color:var(--ai-text-strong)]">
                  {title}
                </h2>
                <p className="text-xs text-[color:var(--ai-text-muted)]">
                  {copy.logCount(logs.length)}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                aria-label={copy.close}
              >
                ✕
              </Button>
            </div>
            <div className={styles.content}>
              <ErrorLogList logs={logs} />
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
