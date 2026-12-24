import type { IncomingMessage } from "node:http";

import {
  ADMIN_GATEWAY_SECRET_HEADER,
  resolveAdminGatewayActor,
} from "@/lib/admin/gateway-auth";
import { type AdminCopy, adminCopyFor } from "@/lib/ui-copy/admin";
import {
  type AdminLocale,
  adminLocaleFromCookieHeader,
} from "@/lib/ui-copy/admin/locale";

/** The page props every Admin page's `getServerSideProps` returns. */
export type AdminLocaleProps = {
  adminLocale: AdminLocale;
  /** The request came through the private gateway: chooses the shell only. */
  adminViaGateway: boolean;
};

/**
 * The request's Admin language and its copy, for `getServerSideProps`: the
 * `jhp_lang` cookie on this host, English when it is absent or unknown (D16).
 * Server-built text (read-failure summaries) must use this copy so it matches
 * the language the page renders in.
 */
export function readAdminLocale(req: Pick<IncomingMessage, "headers">): {
  adminLocale: AdminLocale;
  adminViaGateway: boolean;
  copy: AdminCopy;
} {
  const adminLocale = adminLocaleFromCookieHeader(req.headers.cookie);
  const secret = req.headers[ADMIN_GATEWAY_SECRET_HEADER];
  const adminViaGateway =
    typeof secret === "string" && resolveAdminGatewayActor(secret) !== null;
  return { adminLocale, adminViaGateway, copy: adminCopyFor(adminLocale) };
}
