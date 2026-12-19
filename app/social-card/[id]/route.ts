import "server-only";

import { notFound } from "next/navigation";

import { isCanonicalSocialCardId } from "@/lib/get-social-image-url";
import { getNotionPageInfo, renderSocialCard } from "@/lib/server/social-card";

/**
 * Social card for one public page, stored in the ISR cache on first request.
 *
 * Link crawlers revisit a card about a day later, long after the CDN has
 * dropped it, so the durable ISR entry is what lets a revisit run no function.
 * There is no time-based revalidation: a window shorter than the revisit
 * interval would regenerate on every revisit. Freshness comes from the admin
 * page refresh and from each deployment's empty ISR cache.
 */
export const runtime = "nodejs";
export const dynamic = "force-static";
export const dynamicParams = true;
export const revalidate = false;
export const preferredRegion = "iad1";

export function generateStaticParams(): { id: string }[] {
  return [];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  // Next stores whatever this handler returns, including a 404 or a 500
  // response, and only a thrown error escapes the cache. A malformed id can
  // never become a card, so its 404 may be stored; every failure for a
  // well-formed id must throw so a card that could be valid is never hidden
  // behind a cached error.
  if (!isCanonicalSocialCardId(id)) notFound();

  return renderSocialCard(await getNotionPageInfo({ pageId: id }));
}
