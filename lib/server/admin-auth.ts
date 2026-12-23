import { randomUUID } from "node:crypto";

import type { NextApiRequest, NextApiResponse } from "next";
import { getServerSession } from "next-auth/next";

import type {
  HeaderRevisionVerification,
  NotionHeaderCacheErrorCode,
} from "@/lib/server/notion-header-error";
import { isAllowedAdminEmail } from "@/lib/admin/auth";
import {
  ADMIN_GATEWAY_ORIGIN,
  ADMIN_GATEWAY_SECRET_HEADER,
  resolveAdminGatewayActor,
} from "@/lib/admin/gateway-auth";
import { dbLogger } from "@/lib/logging/logger";
import { authOptions } from "@/lib/server/auth";

export type AdminAccessPath = "gateway" | "google";

export type AdminAuthContext = {
  actorEmail: string;
  requestId: string;
  via: AdminAccessPath;
};

export type AdminMutationResult = "success" | "failure";

export type PublicPageRefreshFailure = {
  stage:
    | "resolve_target"
    | "page_revalidation"
    | "card_revalidation"
    | "header_invalidation"
    | "chat_invalidation";
  code: NotionHeaderCacheErrorCode | "operation_failed";
  pageRevalidated: boolean;
};

function getRequestId(req: NextApiRequest): string {
  const header = req.headers["x-request-id"];
  const value = typeof header === "string" ? header.trim() : "";
  return value.length > 0 && value.length <= 128 ? value : randomUUID();
}

function getHeaderValue(
  headers: NextApiRequest["headers"],
  name: string,
): string | null {
  const value = headers[name];
  return typeof value === "string" ? value : null;
}

function getGatewayActor(req: NextApiRequest): string | null {
  return resolveAdminGatewayActor(
    getHeaderValue(req.headers, ADMIN_GATEWAY_SECRET_HEADER),
  );
}

export async function requireAdminApiAccess(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<AdminAuthContext | null> {
  const requestId = getRequestId(req);
  const gatewayActor = getGatewayActor(req);
  if (gatewayActor) {
    return { actorEmail: gatewayActor, requestId, via: "gateway" };
  }

  try {
    const session = await getServerSession(req, res, authOptions);
    const actorEmail = session?.user?.email;
    if (
      typeof actorEmail === "string" &&
      isAllowedAdminEmail(actorEmail, process.env.ADMIN_GOOGLE_EMAIL)
    ) {
      return { actorEmail, requestId, via: "google" };
    }
  } catch {
    // Treat unavailable or invalid OIDC sessions as unauthenticated.
  }

  res.status(401).json({ error: "Authentication required." });
  return null;
}

export function auditAdminMutation(input: {
  actorEmail: string;
  requestId: string;
  via: AdminAccessPath;
  action: string;
  target: string;
  result: AdminMutationResult;
  failure?: PublicPageRefreshFailure;
  cacheVerification?: HeaderRevisionVerification;
  cacheInvalidation?:
    | "invalidation-requested"
    | "skipped-local"
    | "unavailable"
    | "failed";
}): void {
  dbLogger.info("admin:mutation", {
    actor: input.actorEmail,
    via: input.via,
    action: input.action,
    target: input.target,
    result: input.result,
    requestId: input.requestId,
    ...(input.cacheInvalidation
      ? { cacheInvalidation: input.cacheInvalidation }
      : {}),
    ...(input.cacheVerification
      ? {
          cacheVerification: {
            attempts: input.cacheVerification.attempts,
            missing: input.cacheVerification.missing,
            previous: input.cacheVerification.previous,
            different: input.cacheVerification.different,
            invalid: input.cacheVerification.invalid,
            waitedMs: input.cacheVerification.waitedMs,
            ...(input.cacheVerification.store
              ? {
                  store: {
                    backend: input.cacheVerification.store.backend,
                    invalidation: input.cacheVerification.store.invalidation,
                  },
                }
              : {}),
          },
        }
      : {}),
    ...(input.failure
      ? {
          failure: {
            stage: input.failure.stage,
            code: input.failure.code,
            pageRevalidated: input.failure.pageRevalidated,
          },
        }
      : {}),
  });
}

function getExpectedOrigin(req: NextApiRequest): string | null {
  const host = getHeaderValue(req.headers, "host");
  if (!host) {
    return null;
  }

  const forwardedProto = getHeaderValue(req.headers, "x-forwarded-proto")
    ?.split(",")[0]
    .trim();
  const protocol = forwardedProto || "http";
  return `${protocol}://${host}`;
}

export function requireSameOriginMutation(
  req: NextApiRequest,
  res: NextApiResponse,
): boolean {
  if (getHeaderValue(req.headers, "sec-fetch-site") === "cross-site") {
    res.status(403).json({ error: "Cross-site mutation rejected." });
    return false;
  }

  const origin = getHeaderValue(req.headers, "origin");

  // Through the gateway the device is the credential and there is no cookie, so
  // any page open on that device can send a request here, and sibling apps on
  // the private domain count as same-site. Only the exact origin separates them,
  // and a missing one proves nothing.
  if (getGatewayActor(req)) {
    if (origin !== ADMIN_GATEWAY_ORIGIN) {
      res.status(403).json({ error: "Cross-origin mutation rejected." });
      return false;
    }
    return true;
  }

  if (!origin) {
    return true;
  }

  const expectedOrigin = getExpectedOrigin(req);
  if (!expectedOrigin || origin !== expectedOrigin) {
    res.status(403).json({ error: "Cross-origin mutation rejected." });
    return false;
  }

  return true;
}
