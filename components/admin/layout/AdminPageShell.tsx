"use client";

import type { ReactNode } from "react";

import {
  type AdminSectionId,
  AdminShell,
} from "@/components/admin/layout/AdminShell";
import { PageHeader } from "@/components/ui/page-header";

import styles from "./admin-ingestion-shell.module.css";

export type AdminPageShellProps = {
  section: AdminSectionId;
  /** The page part of the tab title, shown as the breadcrumb's last item. */
  page: string;
  /** See `AdminShell`: false on a detail page below a section's index. */
  sectionIndex?: boolean;
  header: {
    title: ReactNode;
    /** The question this page answers, as a full sentence (guidelines § 4). */
    subtitle: ReactNode;
    /** Freshness and the page's primary action, on the right. */
    actions?: ReactNode;
  };
  headerExtension?: ReactNode;
  children: ReactNode;
};

/** One Admin page: the Console shell, a plain header, then the content. */
export function AdminPageShell({
  section,
  page,
  sectionIndex,
  header,
  headerExtension,
  children,
}: AdminPageShellProps) {
  return (
    <AdminShell section={section} page={page} sectionIndex={sectionIndex}>
      <div className={styles.adminIngestionScope}>
        <PageHeader
          title={header.title}
          subtitle={header.subtitle}
          actions={header.actions}
        />
        {headerExtension && <div className="pb-4">{headerExtension}</div>}
        <div className="space-y-2">{children}</div>
      </div>
    </AdminShell>
  );
}
