import type { NextApiRequest, NextApiResponse } from "next";

import {
  PUBLIC_CHAT_CACHE_TAG,
  PUBLIC_CHAT_CDN_TTL_SECONDS,
  PUBLIC_CHAT_SWR_SECONDS,
  registerPublicChatCacheTag,
} from "./public-chat-cache";
import { loadChatModelSettings } from "./settings/model-settings";

let pending: ReturnType<typeof loadChatModelSettings> | null = null;

export async function loadPublicSettings() {
  if (pending) return pending;
  // Cache only the HTTP response, not origin data: a cache invalidation must
  // never republish an indefinitely cached admin configuration.
  const read = loadChatModelSettings({ forceRefresh: true });
  pending = read;
  try {
    return await read;
  } finally {
    if (pending === read) pending = null;
  }
}

export async function cachePublicSettingsResponse(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (
    req.headers.authorization ||
    Object.keys(req.query ?? {}).length > 0 ||
    res.hasHeader("Set-Cookie") ||
    res.statusCode !== 200
  )
    return;
  if (
    !(await registerPublicChatCacheTag()) ||
    res.hasHeader("Set-Cookie") ||
    res.statusCode !== 200
  )
    return;
  // Shares the shell's lifetime and tag: freshness after an admin save comes
  // from invalidating this tag, not from the TTL, so the TTL must stay above
  // the availability-probe interval or every probe re-invokes the function.
  res.setHeader(
    "Cache-Control",
    `public, max-age=0, s-maxage=${PUBLIC_CHAT_CDN_TTL_SECONDS}, stale-while-revalidate=${PUBLIC_CHAT_SWR_SECONDS}`,
  );
  res.setHeader("Vercel-Cache-Tag", PUBLIC_CHAT_CACHE_TAG);
}
