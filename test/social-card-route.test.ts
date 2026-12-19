import assert from "node:assert/strict";
import test from "node:test";

import {
  bundleWithCardFixture,
  cardPageId as pageId,
  cardRecordMap,
  NOT_FOUND_DIGEST,
} from "./helpers/social-card-fixture";

type RouteModule = {
  GET: (
    request: Request,
    context: { params: Promise<{ id: string }> },
  ) => Promise<Response>;
  dynamic: unknown;
  dynamicParams: unknown;
  revalidate: unknown;
  runtime: unknown;
  preferredRegion: unknown;
  generateStaticParams: () => unknown;
};

async function route(siteConfig?: Record<string, unknown>) {
  return bundleWithCardFixture<RouteModule>("app/social-card/[id]/route.ts", {
    siteConfig,
  });
}

function get(module: RouteModule, id: string) {
  return module.GET(new Request(`https://studio.example/social-card/${id}`), {
    params: Promise.resolve({ id }),
  });
}

function digestOf(err: unknown): unknown {
  return (err as { digest?: unknown }).digest;
}

void test("a dashed id renders the card at 1200x630", async () => {
  const module = await route();
  const response = await get(module, pageId);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /An observable card/);
  assert.deepEqual(module.fixture.reads, [pageId]);
  assert.equal(module.fixture.renderOptions?.width, 1200);
  assert.equal(module.fixture.renderOptions?.height, 630);
});

void test("route config stores the card without time-based revalidation", async () => {
  const module = await route();
  assert.equal(module.dynamic, "force-static");
  assert.equal(module.dynamicParams, true);
  assert.equal(module.revalidate, false);
  assert.equal(module.runtime, "nodejs");
  assert.equal(module.preferredRegion, "iad1");
  assert.deepEqual(module.generateStaticParams(), []);
});

void test("malformed ids are a 404 before any Notion read", async () => {
  const module = await route();
  for (const id of [
    "28299029c0b481ce8999d425287d3db6",
    "28299029-C0B4-81CE-8999-D425287D3DB6",
    `x${pageId}`,
    "junk",
  ]) {
    await assert.rejects(
      get(module, id),
      (err: unknown) => digestOf(err) === NOT_FOUND_DIGEST,
    );
  }
  assert.deepEqual(module.fixture.reads, []);
});

void test("well-formed failing ids throw and never return a response", async () => {
  const failing = await route();
  failing.fixture.readFailure = "Notion unavailable";
  await assert.rejects(
    get(failing, pageId),
    (err: unknown) => digestOf(err) !== NOT_FOUND_DIGEST,
  );

  const missing = await route();
  missing.fixture.recordMap.block = {};
  await assert.rejects(
    get(missing, pageId),
    (err: unknown) => digestOf(err) !== NOT_FOUND_DIGEST,
  );

  const foreign = await route({
    rootNotionSpaceId: "44444444-4444-4444-8444-444444444444",
  });
  foreign.fixture.recordMap = cardRecordMap({
    spaceId: "33333333-3333-4333-8333-333333333333",
  });
  await assert.rejects(
    get(foreign, pageId),
    (err: unknown) => digestOf(err) !== NOT_FOUND_DIGEST,
  );
});
