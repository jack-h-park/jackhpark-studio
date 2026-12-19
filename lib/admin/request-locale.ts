import type { IncomingMessage } from "node:http";

import { type AdminCopy, adminCopyFor } from "@/lib/ui-copy/admin";
import {
  type AdminLocale,
  adminLocaleFromCookieHeader,
} from "@/lib/ui-copy/admin/locale";

/** The page prop every Admin page's `getServerSideProps` returns. */
export type AdminLocaleProps = { adminLocale: AdminLocale };

/**
 * The request's Admin language and its copy, for `getServerSideProps`: the
 * `jhp_lang` cookie on this host, English when it is absent or unknown (D16).
 * Server-built text (read-failure summaries) must use this copy so it matches
 * the language the page renders in.
 */
export function readAdminLocale(req: Pick<IncomingMessage, "headers">): {
  adminLocale: AdminLocale;
  copy: AdminCopy;
} {
  const adminLocale = adminLocaleFromCookieHeader(req.headers.cookie);
  return { adminLocale, copy: adminCopyFor(adminLocale) };
}
