// Browser tab titles follow the shared guidelines' D19 format: `<Page> · <App>`,
// one separator. On this site the app part is "Jack H. Park Studio" for public
// pages and "Admin" for /admin/*; the site's home has no page part.

import { adminCatalog } from "@/lib/ui-copy/admin";

export const TAB_TITLE_SEPARATOR = " · ";
export const PUBLIC_APP_NAME = "Jack H. Park Studio";
// "Admin" is the surface's name, so it stays as named in Korean too (§ 4).
export const ADMIN_APP_NAME = adminCatalog.en.shell.appName;

/** `<Page> · Jack H. Park Studio`, or the bare app name for the home page. */
export function publicTabTitle(page?: string | null): string {
  const trimmed = page?.trim();
  // A Notion page titled like the site itself (the /studio home) would
  // otherwise read "Jack H. Park Studio · Jack H. Park Studio".
  if (!trimmed || trimmed === PUBLIC_APP_NAME) return PUBLIC_APP_NAME;
  return `${trimmed}${TAB_TITLE_SEPARATOR}${PUBLIC_APP_NAME}`;
}

/** `<Page> · Admin` for every /admin/* page. */
export function adminTabTitle(page: string): string {
  return `${page.trim()}${TAB_TITLE_SEPARATOR}${ADMIN_APP_NAME}`;
}
