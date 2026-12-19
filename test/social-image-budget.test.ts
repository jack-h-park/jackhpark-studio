import assert from "node:assert/strict";
import test from "node:test";

import type { NotionPageInfo } from "../lib/types";
import {
  bundleWithCardFixture,
  cardCover,
  cardFallback,
  cardPageId as pageId,
  cardRecordMap,
} from "./helpers/social-card-fixture";

const socialCover = "https://images.unsplash.com/social.jpg?w=800";

type CardModule = {
  getNotionPageInfo: (input: { pageId: string }) => Promise<NotionPageInfo>;
  renderSocialCard: (info: NotionPageInfo) => Response;
};

async function cardModule(siteConfig?: Record<string, unknown>) {
  return bundleWithCardFixture<CardModule>("lib/server/social-card.tsx", {
    siteConfig,
  });
}

void test("social metadata validates the displayed cover without looking up the unused author icon", async () => {
  const module = await cardModule();
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.title, "An observable card");
  assert.equal(info.author, "Fixture Author");
  assert.equal(info.image, `${cardCover}?w=1200&fit=max`);
  assert.deepEqual(module.fixture.reads, [pageId]);
  assert.deepEqual(module.fixture.heads, [cardCover]);
});

void test("an explicit social image retains priority over the page cover", async () => {
  const module = await cardModule();
  module.fixture.recordMap = cardRecordMap({ socialImage: socialCover });
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.image, socialCover);
  assert.deepEqual(module.fixture.heads, [socialCover]);
});

void test("a failed cover validation keeps the configured fallback image", async () => {
  const module = await cardModule();
  module.fixture.rejected = [cardCover];
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.image, cardFallback);
  assert.deepEqual(module.fixture.heads, [cardCover]);
});

void test("renderSocialCard renders the selected cover, title and author at the existing card dimensions", async () => {
  const module = await cardModule();
  const response = module.renderSocialCard(
    await module.getNotionPageInfo({ pageId }),
  );
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /An observable card/);
  assert.match(html, /Fixture Author/);
  assert.match(html, /cover\.jpg\?w=1200&amp;fit=max/);
  assert.doesNotMatch(html, /unused-author/);
  assert.equal(module.fixture.renderOptions?.width, 1200);
  assert.equal(module.fixture.renderOptions?.height, 630);
  assert.deepEqual(module.fixture.heads, [cardCover]);
});

void test("social metadata disables body enrichment while retaining collection properties", async () => {
  const module = await cardModule();
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.author, "Fixture Author");
  assert.deepEqual(module.fixture.readOptions, [
    {
      chunkLimit: 1,
      fetchCollections: false,
      fetchMissingBlocks: false,
      fetchRelationPages: false,
      signFileUrls: false,
    },
  ]);
});

void test("metadata uses the requested wrapped root even when an unrelated block comes first", async () => {
  const module = await cardModule();
  const root = module.fixture.recordMap.block[pageId]!;
  module.fixture.recordMap.block = {
    unrelated: {
      ...root,
      value: {
        ...root.value,
        id: "unrelated",
        properties: { title: [["Wrong title"]] },
      },
    },
    [pageId]: {
      ...root,
      value: { role: "reader", value: root.value },
    },
  };
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.title, "An observable card");
  assert.equal(info.author, "Fixture Author");
});

void test("a page from another workspace throws other_workspace", async () => {
  const module = await cardModule({
    rootNotionSpaceId: "44444444-4444-4444-8444-444444444444",
  });
  module.fixture.recordMap = cardRecordMap({
    spaceId: "33333333-3333-4333-8333-333333333333",
  });
  await assert.rejects(
    module.getNotionPageInfo({ pageId }),
    (err: unknown) =>
      (err as { code?: unknown }).code === "other_workspace",
  );
});

void test("a record map without the requested block throws missing_block", async () => {
  const module = await cardModule();
  module.fixture.recordMap.block = {};
  await assert.rejects(
    module.getNotionPageInfo({ pageId }),
    (err: unknown) => (err as { code?: unknown }).code === "missing_block",
  );
});

void test("an untitled page renders the logo card", async () => {
  const module = await cardModule();
  module.fixture.recordMap = cardRecordMap({ title: "" });
  const info = await module.getNotionPageInfo({ pageId });
  assert.equal(info.title, "");
  const html = await module.renderSocialCard(info).text();
  assert.match(html, /STUDIO/);
});
