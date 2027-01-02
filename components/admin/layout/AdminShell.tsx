"use client";

import Link from "next/link";
import { useRouter } from "next/router";
import { signOut } from "next-auth/react";
import { type ReactNode, useCallback, useState } from "react";

import type { AdminCopy } from "@/lib/ui-copy/admin";
import { AdminStudioBar } from "@/components/admin/layout/AdminStudioBar";
import { ThemeControl } from "@/components/ThemeControl";
import { useRouteLoading } from "@/hooks/use-route-loading";
import { useAdminViaGateway } from "@/lib/admin/gateway-context";
import { OWNER_MARKER_PATH } from "@/lib/analytics/owner-marker";
import { host } from "@/lib/config";
import { useAdminCopy, useAdminLocale } from "@/lib/ui-copy/admin/context";
import {
  ADMIN_LANGUAGE_NAMES,
  ADMIN_LOCALES,
  adminLangCookie,
  type AdminLocale,
} from "@/lib/ui-copy/admin/locale";
import { cn } from "@/lib/utils";

import styles from "./admin-shell.module.css";

export type AdminSectionId =
  | "ingestion"
  | "documents"
  | "interview-bank"
  | "chat-config";

/** Admin's own sections, in one product-header row (shared guidelines D18). */
export const ADMIN_SECTIONS: ReadonlyArray<{
  id: AdminSectionId;
  href: string;
  labelKey: keyof AdminCopy["shell"]["sections"];
}> = [
  { id: "ingestion", href: "/admin/ingestion", labelKey: "ingestion" },
  { id: "documents", href: "/admin/documents", labelKey: "documents" },
  {
    id: "interview-bank",
    href: "/admin/interview-bank",
    labelKey: "interviewBank",
  },
  { id: "chat-config", href: "/admin/chat-config", labelKey: "chatConfig" },
];

const LANGUAGE_OPTIONS = ADMIN_LOCALES.map((value) => ({
  value,
  label: ADMIN_LANGUAGE_NAMES[value],
  lang: value,
}));

export const ADMIN_HOME_HREF = "/admin/ingestion";
const MARK_SRC = "/favicon-32x32.png";

export type AdminShellProps = {
  section: AdminSectionId;
  /** The page part of the tab title (`<Page> · Admin`), shown as the last crumb. */
  page: string;
  /**
   * False on a page below a section's index (a document's detail page): the
   * section link is then marked as the current location, not the current page.
   */
  sectionIndex?: boolean;
  children: ReactNode;
};

/**
 * The Admin Console shell (D18): the JHP mark, "Admin" and the current page as
 * a breadcrumb, the display settings button and Sign out. There is no Apps
 * disclosure: the private apps are tailnet-only and are never listed on the
 * public domain. Through the private gateway the shared Studio app bar takes
 * the bar's place, and there is no session to sign out of.
 */
export function AdminShell({
  section,
  page,
  sectionIndex = true,
  children,
}: AdminShellProps) {
  const isLoading = useRouteLoading(180);
  const copy = useAdminCopy().shell;
  const locale = useAdminLocale();
  const viaGateway = useAdminViaGateway();
  const router = useRouter();
  // The chosen language, shown checked while the page's data is re-read in
  // it; cleared once the page renders in that language.
  const [pendingLocale, setPendingLocale] = useState<AdminLocale | null>(null);
  if (pendingLocale !== null && pendingLocale === locale) {
    setPendingLocale(null);
  }

  // The cookie is the whole preference (D16). Re-running the page's
  // getServerSideProps renders it, and its server-built text, in the new
  // language without a full reload or a lost scroll position.
  const showLanguage = useCallback(
    (next: AdminLocale) => {
      setPendingLocale(next);
      void router.replace(router.asPath, undefined, { scroll: false });
    },
    [router],
  );
  const changeLanguage = useCallback(
    (next: AdminLocale) => {
      // The Cookie Store API is not in every browser Admin is used in.
      // eslint-disable-next-line unicorn/no-document-cookie
      document.cookie = adminLangCookie(next);
      showLanguage(next);
    },
    [showLanguage],
  );

  return (
    <div
      data-theme="jp"
      data-admin-console=""
      className={cn(styles.shell, viaGateway && styles.studio)}
    >
      {viaGateway ? (
        <AdminStudioBar
          page={page}
          homeHref={ADMIN_HOME_HREF}
          markSrc={MARK_SRC}
          language={pendingLocale ?? locale}
          onLanguageChange={showLanguage}
        />
      ) : (
        <header className={styles.bar}>
          <div className={cn(styles.column, styles.barInner)}>
            <nav
              aria-label={copy.breadcrumbAriaLabel}
              className={styles.crumbs}
            >
              <ol className={styles.crumbList}>
                <li className={styles.crumbItem}>
                  <Link
                    href="/"
                    className={cn(styles.crumbLink, "focus-ring")}
                    aria-label={copy.homeAriaLabel}
                    prefetch={false}
                  >
                    {/* A 24 px brand mark; the image optimizer adds nothing here. */}
                    <img
                      src={MARK_SRC}
                      alt=""
                      width={24}
                      height={24}
                      className={styles.mark}
                    />
                  </Link>
                </li>
                <li className={styles.crumbItem}>
                  <Link
                    href={ADMIN_HOME_HREF}
                    className={cn(
                      styles.crumbLink,
                      styles.appName,
                      "focus-ring",
                    )}
                  >
                    {copy.appName}
                  </Link>
                </li>
                <li className={cn(styles.crumbItem, styles.pageItem)}>
                  <span aria-current="page" className={styles.pageCrumb}>
                    {page}
                  </span>
                </li>
              </ol>
            </nav>
            <div className={styles.barActions}>
              <ThemeControl
                className={styles.theme}
                copy={copy.display}
                language={{
                  label: copy.display.languageGroup,
                  value: pendingLocale ?? locale,
                  options: LANGUAGE_OPTIONS,
                  onChange: changeLanguage,
                }}
              />
              <button
                type="button"
                className={cn(styles.barButton, "focus-ring")}
                onClick={() => {
                  void signOut({ callbackUrl: "/admin/sign-in" });
                }}
              >
                {copy.signOut}
              </button>
            </div>
          </div>
        </header>
      )}

      <nav aria-label={copy.sectionsAriaLabel} className={styles.sections}>
        <div className={cn(styles.column, styles.sectionsInner)}>
          <ul className={styles.sectionList}>
            {ADMIN_SECTIONS.map((item) => {
              const current = item.id === section;
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    aria-current={
                      current ? (sectionIndex ? "page" : "true") : undefined
                    }
                    className={cn(styles.sectionLink, "focus-ring")}
                  >
                    {copy.sections[item.labelKey]}
                  </Link>
                </li>
              );
            })}
          </ul>
          {isLoading && (
            <span role="status" className={styles.loading}>
              <span className="sr-only">{copy.loadingPage}</span>
            </span>
          )}
        </div>
      </nav>

      <main className={cn(styles.column, styles.main)}>{children}</main>

      <div className={cn(styles.column, styles.afterMain)}>
        {/* Absolute: through the gateway, Admin is not on the public site. */}
        <a
          href={`${host}${OWNER_MARKER_PATH}`}
          target="_blank"
          rel="noreferrer"
          className={cn(styles.afterMainLink, "focus-ring")}
        >
          {copy.markOwnBrowser}
        </a>
      </div>
    </div>
  );
}
