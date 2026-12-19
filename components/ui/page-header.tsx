import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import styles from "./page-header.module.css";

/**
 * The studio copy of the kit's `PageHeader` (shared guidelines D20: same name
 * and props). `subtitle` states the question the page answers, as a sentence.
 */
export function PageHeader({
  title,
  subtitle,
  trail,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  trail?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn(styles.header, className)}>
      <div className={styles.text}>
        {trail}
        <h1 className={styles.title}>{title}</h1>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
