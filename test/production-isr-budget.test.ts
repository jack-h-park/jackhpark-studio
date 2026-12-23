import assert from "node:assert";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  NOTION_PAGE_ISR_REVALIDATE_SECONDS,
  PUBLIC_PAGE_ISR_REVALIDATE_SECONDS,
  UNKNOWN_NOTION_ROUTE_REVALIDATE_SECONDS,
} from "@/lib/server/public-page-isr";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

void describe("production ISR budget", () => {
  void it("regenerates Notion pages weekly and /studio every six hours while the record-map and negative caches stay at one hour", async () => {
    const [siteConfig, studioPage, dynamicPage, revalidationRoute] =
      await Promise.all([
        readFile(path.join(repoRoot, "site.config.ts"), "utf8"),
        readFile(
          path.join(repoRoot, "lib", "server", "studio-static-props.ts"),
          "utf8",
        ),
        readFile(
          path.join(
            repoRoot,
            "lib",
            "server",
            "dynamic-notion-static-props.ts",
          ),
          "utf8",
        ),
        readFile(
          path.join(
            repoRoot,
            "pages",
            "api",
            "admin",
            "revalidate-public-page.ts",
          ),
          "utf8",
        ),
      ]);

    assert.equal(NOTION_PAGE_ISR_REVALIDATE_SECONDS, 604_800);
    assert.equal(UNKNOWN_NOTION_ROUTE_REVALIDATE_SECONDS, 3600);
    assert.equal(PUBLIC_PAGE_ISR_REVALIDATE_SECONDS, 21_600);
    assert.match(
      studioPage,
      /return \{ props, revalidate: PUBLIC_PAGE_ISR_REVALIDATE_SECONDS \}/,
    );
    assert.match(
      dynamicPage,
      /revalidate: NOTION_PAGE_ISR_REVALIDATE_SECONDS,/,
    );
    assert.match(
      dynamicPage,
      /notFound: true,\s+revalidate: UNKNOWN_NOTION_ROUTE_REVALIDATE_SECONDS,/,
    );
    assert.doesNotMatch(dynamicPage, /PUBLIC_PAGE_ISR_REVALIDATE_SECONDS/);
    assert.doesNotMatch(dynamicPage, /revalidate: \d/);
    assert.match(siteConfig, /notionPageCacheTTLSeconds:\s*3600/);
    assert.match(revalidationRoute, /requireAdminApiAccess/);
    assert.match(revalidationRoute, /requireSameOriginMutation/);
    assert.match(revalidationRoute, /auditAdminMutation/);
    assert.match(revalidationRoute, /await res\.revalidate\(target\.path\)/);
    assert.match(revalidationRoute, /await res\.revalidate\(cardPath\)/);
    assert.match(
      revalidationRoute,
      /try \{\s+const siteMap = await getSiteMap\(\);\s+target = resolvePublicPageRevalidationTarget\(/,
    );
    assert.match(
      revalidationRoute,
      /target: target\?\.path \?\? "public-page"/,
    );
  });
});
