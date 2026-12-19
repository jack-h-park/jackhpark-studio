import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import * as config from "@/lib/config";
import {
  getSocialCardPath,
  getSocialImageUrl,
} from "@/lib/get-social-image-url";

const dashedPath = "/social-card/28299029-c0b4-81ce-8999-d425287d3db6";

void test("compact and dashed spellings produce one card path", () => {
  for (const id of [
    "28299029c0b481ce8999d425287d3db6",
    "28299029-c0b4-81ce-8999-d425287d3db6",
    "28299029C0B481CE8999D425287D3DB6",
  ]) {
    assert.equal(getSocialCardPath(id), dashedPath);
  }
});

void test("getSocialImageUrl is absolute and null without an id", () => {
  const url = getSocialImageUrl("28299029c0b481ce8999d425287d3db6");
  assert.equal(url, `${config.host}${dashedPath}`);
  assert.equal(getSocialImageUrl(undefined), null);
});

void test("an unparseable id yields no card path", () => {
  assert.equal(getSocialCardPath("fixture"), null);
  assert.equal(getSocialCardPath(undefined), null);
});

void test("the feed enclosure is declared as PNG", () => {
  assert.match(readFileSync("pages/feed.tsx", "utf8"), /type: "image\/png"/);
});
