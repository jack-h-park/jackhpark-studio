/**
 * Admin's interface language (shared UX guidelines § 4, D1 and D16). English
 * is the default and Korean the second language. The public pages and the
 * public chat stay English only, so nothing outside `/admin` reads this.
 *
 * On jackhpark.com Admin cannot read the `jhp_lang` cookie the jackpark.me
 * apps share, so it keeps a cookie of its own with the same name and values.
 * Through the private gateway it is on their domain and uses the shared one. The cookie's path is `/`, not `/admin`: Admin's client-side
 * navigation fetches page data from `/_next/data/…`, which a cookie scoped to
 * `/admin` would never reach. Only Admin routes read it (`isAdminPath`).
 */
export type AdminLocale = "en" | "ko";

export const ADMIN_LOCALES: readonly AdminLocale[] = ["en", "ko"];

/** An absent or unknown cookie means English (D16). */
export const DEFAULT_ADMIN_LOCALE: AdminLocale = "en";

export const ADMIN_LANG_COOKIE = "jhp_lang";

export const ADMIN_LANG_COOKIE_PATH = "/";

/** A year: the choice should outlive any session. */
const ADMIN_LANG_COOKIE_MAX_AGE = 31_536_000;

/**
 * Each language named in itself, the same in both catalogs, so a reader who
 * cannot read the current language can still find their own.
 */
export const ADMIN_LANGUAGE_NAMES: Record<AdminLocale, string> = {
  en: "English",
  ko: "한국어",
};

/** `Intl` locale per interface language (guidelines § 7, D12). */
export const ADMIN_INTL_LOCALE: Record<AdminLocale, string> = {
  en: "en-US",
  ko: "ko-KR",
};

/** Case and surrounding space are forgiven; anything else is the default. */
export function parseAdminLocale(raw: unknown): AdminLocale {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return value === "ko" || value === "en" ? value : DEFAULT_ADMIN_LOCALE;
}

/** True for `/admin` and every route below it, never for `/administrator`. */
export function isAdminPath(pathname: string | null | undefined): boolean {
  return (
    typeof pathname === "string" &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  );
}

/** Reads the language from a raw `Cookie` request header. */
export function adminLocaleFromCookieHeader(
  header: string | null | undefined,
): AdminLocale {
  if (!header) {
    return DEFAULT_ADMIN_LOCALE;
  }
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() === ADMIN_LANG_COOKIE) {
      return parseAdminLocale(decodeURIComponent(part.slice(eq + 1)));
    }
  }
  return DEFAULT_ADMIN_LOCALE;
}

/** The `document.cookie` assignment the public domain's language radio writes. */
export function adminLangCookie(locale: AdminLocale): string {
  return `${ADMIN_LANG_COOKIE}=${locale}; path=${ADMIN_LANG_COOKIE_PATH}; max-age=${ADMIN_LANG_COOKIE_MAX_AGE}; samesite=lax`;
}
