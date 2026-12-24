"use client";

import "@/styles/studio-ui/jhp-nav.css";

import { useEffect, useState } from "react";

import {
  StudioAppBar,
  type StudioDirectory,
} from "@/components/studio-ui/studio-app-bar";
import { adminCatalog } from "@/lib/ui-copy/admin";
import { useAdminCopy, useAdminLocale } from "@/lib/ui-copy/admin/context";
import {
  ADMIN_LANG_COOKIE,
  type AdminLocale,
} from "@/lib/ui-copy/admin/locale";
import { useDarkMode } from "@/lib/use-dark-mode";

import styles from "./admin-shell.module.css";

const DIRECTORY_URL = "/service-directory.json";
const SERVICE_ID = "dotcom";
const LAUNCHER_URL = "https://www.jackpark.me";

/** This app alone: what the bar shows until the gateway's list arrives. */
const OWN_ENTRY: StudioDirectory = {
  version: 0,
  groups: {
    external: {
      en: adminCatalog.en.shell.studioBar.externalTools,
      ko: adminCatalog.ko.shell.studioBar.externalTools,
    },
  },
  services: [
    {
      id: SERVICE_ID,
      name: {
        en: adminCatalog.en.shell.studioBar.appName,
        ko: adminCatalog.ko.shell.studioBar.appName,
      },
      url: "/",
      group: "operations",
    },
  ],
};

/** Null when the list cannot be read or is not in the expected form. */
async function fetchDirectory(
  signal: AbortSignal,
): Promise<StudioDirectory | null> {
  try {
    const response = await fetch(DIRECTORY_URL, { signal });
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as Partial<StudioDirectory>;
    return body.groups && Array.isArray(body.services)
      ? (body as StudioDirectory)
      : null;
  } catch {
    return null;
  }
}

/**
 * The shared Studio app bar, for Admin through the private gateway only. The
 * app list is read from the gateway at run time and is never bundled: this
 * site's JavaScript is public and the list names private apps.
 */
export function AdminStudioBar({
  page,
  homeHref,
  markSrc,
  language,
  onLanguageChange,
}: {
  page: string;
  homeHref: string;
  markSrc: string;
  language: AdminLocale;
  onLanguageChange: (next: AdminLocale) => void;
}) {
  const locale = useAdminLocale();
  const copy = useAdminCopy().shell.studioBar;
  const { setPreference } = useDarkMode();
  const [directory, setDirectory] = useState(OWN_ENTRY);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void fetchDirectory(controller.signal).then((loaded) => {
      if (controller.signal.aborted) {
        return;
      }
      if (loaded) {
        setDirectory(loaded);
      } else {
        setFailed(true);
      }
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    // The first gateway release wrote the language for this host only, and that
    // cookie would hide the shared one. Without a Domain this removes just it.
    // eslint-disable-next-line unicorn/no-document-cookie
    document.cookie = `${ADMIN_LANG_COOKIE}=; path=/; max-age=0`;
  }, []);

  return (
    <StudioAppBar
      directory={directory}
      currentId={SERVICE_ID}
      locale={locale}
      homeHref={homeHref}
      page={page}
      languages={["en", "ko"]}
      language={language}
      onLanguageChange={onLanguageChange}
      onThemeChange={setPreference}
      markSrc={markSrc}
    >
      {failed && (
        <p className={styles.listFailed} role="status">
          {copy.listFailed} <a href={LAUNCHER_URL}>{copy.openLauncher}</a>
        </p>
      )}
    </StudioAppBar>
  );
}
