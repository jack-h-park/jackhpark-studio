import { type NextRequest } from "next/server";
import { parsePageId } from "notion-utils";

import * as libConfig from "@/lib/config";
import { getNotionPageInfo, renderSocialCard } from "@/lib/server/social-card";

// Concentrate sparse card requests where the renderer is most often warm.
export const config = { runtime: "edge", regions: ["iad1"] };

export default async function OGImage(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const pageId = parsePageId(
    searchParams.get("id") || libConfig.rootNotionPageId,
  );
  if (!pageId) {
    return new Response("Invalid notion page id", { status: 400 });
  }

  return renderSocialCard(await getNotionPageInfo({ pageId }));
}
