import { parsePageId } from "notion-utils";

import { host } from "@/lib/config";
import { errorMessage } from "@/lib/error-message";

export const SOCIAL_CARD_BASE_PATH = "/social-card";

// One card has exactly one ISR entry and one path to invalidate, so the
// route serves only this spelling. Dashed rather than compact because an old
// compact URL can be redirected to it, while a redirect cannot strip dashes.
const CANONICAL_CARD_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function isCanonicalSocialCardId(id: string): boolean {
  return CANONICAL_CARD_ID.test(id);
}

export function getSocialCardPath(pageId: string | undefined): string | null {
  if (!pageId) return null;
  // notion-utils only recognises lowercase ids.
  const id = parsePageId(pageId.toLowerCase(), { uuid: true });
  return id && isCanonicalSocialCardId(id)
    ? `${SOCIAL_CARD_BASE_PATH}/${id}`
    : null;
}

export function getSocialImageUrl(pageId: string | undefined): string | null {
  const path = getSocialCardPath(pageId);
  if (!path) return null;

  try {
    return new URL(path, host).toString();
  } catch (err: unknown) {
    console.warn("error invalid social image url", pageId, errorMessage(err));
  }

  return null;
}
