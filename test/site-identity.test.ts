import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import siteConfig from "../site.config";

// Guidelines § 3: one product name and the JHP mark icon set; the cartoon
// avatar is for people only, never an icon.

const root = process.cwd();
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

type Manifest = { name: string; icons: { src: string }[] };

void describe("site identity", () => {
  const manifest = JSON.parse(read("public/manifest.json")) as Manifest;

  void it("names the manifest exactly as the site config does", () => {
    assert.equal(manifest.name, siteConfig.name);
    assert.equal(manifest.name, "Jack H. Park Studio");
  });

  void it("lists only icon files that exist in public/", () => {
    for (const icon of manifest.icons) {
      assert.ok(
        existsSync(path.join(root, "public", icon.src)),
        `${icon.src} is listed in the manifest but missing from public/`,
      );
    }
  });

  void it("does not use the cartoon avatar as the chat launcher icon", () => {
    const launcher = read("components/chat/ChatFloatingWidget.tsx");
    assert.doesNotMatch(launcher, /avatar-favicon/);
  });
});
