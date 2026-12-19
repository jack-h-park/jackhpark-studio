import type { JSX } from "react";

import { Button } from "@/components/ui/button";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

import styles from "./admin-states.module.css";

export type AdminLoadAlertProps = {
  title: string;
  hint: string;
  /** Technical reasons, kept one step away in a disclosure. */
  details?: string[];
  onRetry?: () => void;
  retryLabel?: string;
};

/**
 * A failed (or partly failed) read on an Admin page. Danger tone with
 * `role="alert"` so a failure is announced and never reads as an empty list.
 */
export function AdminLoadAlert({
  title,
  hint,
  details = [],
  onRetry,
  retryLabel,
}: AdminLoadAlertProps): JSX.Element {
  const copy = useAdminCopy().states;
  return (
    <div role="alert" className={styles.alert} data-state="error">
      <p className={styles.title}>{title}</p>
      <p className={styles.hint}>{hint}</p>
      {details.length > 0 ? (
        <details className={styles.details}>
          <summary>{copy.technicalDetails}</summary>
          <ul className={styles.detailList}>
            {details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        </details>
      ) : null}
      {onRetry ? (
        <div className={styles.actions}>
          <Button size="sm" variant="outline" onClick={onRetry}>
            {retryLabel ?? copy.retry}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** Replaces a section's numbers when the read behind them failed. */
export function AdminUnavailableNote({
  children,
}: {
  children: string;
}): JSX.Element {
  return (
    <p className={styles.unavailable} data-state="unavailable">
      {children}
    </p>
  );
}
