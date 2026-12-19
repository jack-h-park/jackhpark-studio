import type { JSX } from "react";
import { FiCheck } from "@react-icons/all-files/fi/FiCheck";

import type { FaultCountDisplay } from "@/lib/admin/ingestion-formatters";

import styles from "./admin-states.module.css";

/**
 * Renders a fault count: a number when there are faults, a calm success
 * "✓ None" when there are none, and `—` only when the count is unknown.
 */
export function FaultCountValue({
  display,
}: {
  display: FaultCountDisplay;
}): JSX.Element {
  if (display.state === "all-clear") {
    return (
      <span className={styles.allClear} data-state="all-clear">
        <FiCheck className={styles.allClearIcon} aria-hidden="true" />
        {display.text}
      </span>
    );
  }
  return <span data-state={display.state}>{display.text}</span>;
}
