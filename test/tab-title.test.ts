import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { adminTabTitle, publicTabTitle } from "@/lib/tab-title";

// Guidelines D19: `<Page> · <App>`, one separator, "Jack H. Park Studio" for
// public pages and "Admin" for /admin/*.

void describe("tab titles (D19)", () => {
  void it("formats public pages, the home page and the public chat", () => {
    assert.equal(
      publicTabTitle("Privacy policy"),
      "Privacy policy · Jack H. Park Studio",
    );
    assert.equal(
      publicTabTitle("Ask JackGPT"),
      "Ask JackGPT · Jack H. Park Studio",
    );
    assert.equal(publicTabTitle(), "Jack H. Park Studio");
    assert.equal(publicTabTitle("  "), "Jack H. Park Studio");
  });

  void it("does not repeat the app name for a page titled like the site", () => {
    assert.equal(publicTabTitle("Jack H. Park Studio"), "Jack H. Park Studio");
  });

  void it("formats admin pages", () => {
    assert.equal(adminTabTitle("Ingestion"), "Ingestion · Admin");
  });

  void it("leaves no hand-written tab title in pages or the app router", () => {
    const root = process.cwd();
    const walk = (dir: string): string[] =>
      readdirSync(path.join(root, dir)).flatMap((name) => {
        const rel = path.join(dir, name);
        return statSync(path.join(root, rel)).isDirectory() ? walk(rel) : [rel];
      });
    const offenders = [
      ...walk("pages"),
      ...walk("app"),
      "components/PageHead.tsx",
    ]
      .filter((file) => file.endsWith(".tsx"))
      .filter((file) => {
        const source = readFileSync(path.join(root, file), "utf8");
        const titles = [...source.matchAll(/<title>([^<]*)<\/title>/g)].map(
          (match) => match[1]!,
        );
        const metadataTitle = /^\s*title:\s*["'`]/m.test(source);
        return (
          metadataTitle ||
          titles.some(
            (title) =>
              !/TabTitle\(|PAGE_TAB_TITLE|^\{`[^`]+ · \$\{config\.name\}`\}$/.test(
                title,
              ),
          )
        );
      });
    assert.deepEqual(offenders, []);
  });
});
