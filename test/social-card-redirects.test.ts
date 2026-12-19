import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";

import { socialImageRedirects } from "@/lib/social-card-redirects.mjs";

const compact = "28299029c0b481ce8999d425287d3db6";
const dashed = "28299029-c0b4-81ce-8999-d425287d3db6";

// Applies the rules the way Next does for these cases: the first rule whose
// `id` query condition matches wins, and its named captures fill the
// destination.
function resolve(id: string | undefined): string | null {
  for (const rule of socialImageRedirects()) {
    const condition = rule.has.find((entry) => entry.key === "id");
    if (id === undefined || !condition) continue;
    const groups = new RegExp(condition.value).exec(id)?.groups;
    if (!groups) continue;
    return rule.destination.replaceAll(
      /:(\w+)/g,
      (_match: string, key: string) => groups[key] ?? "",
    );
  }
  return null;
}

void test("redirect rules match only on a well-formed id", () => {
  assert.equal(resolve(dashed), `/social-card/${dashed}`);
  assert.equal(resolve(compact), `/social-card/${dashed}`);
  for (const id of [undefined, "junk", compact.toUpperCase(), `x${compact}`]) {
    assert.equal(resolve(id), null);
  }
  for (const rule of socialImageRedirects()) {
    assert.equal(rule.source, "/api/social-image");
    assert.equal(rule.permanent, false);
    assert.deepEqual(
      rule.has.map((entry) => [entry.type, entry.key]),
      [["query", "id"]],
    );
  }
});

void test("next.config redirects are the social image rules", async () => {
  const nextConfig = (await import("../next.config.js")) as {
    default: { redirects: () => Promise<unknown> };
  };
  assert.deepEqual(
    await nextConfig.default.redirects(),
    socialImageRedirects(),
  );
});

void test("the Edge route is gone", () => {
  assert.equal(existsSync("pages/api/social-image.tsx"), false);
});
