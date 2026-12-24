import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

// Guidelines § 8: every interactive element shows a visible focus indicator
// (the shared kit's ring) and an outline is never removed without one.

const root = process.cwd();
const SCANNED_DIRS = ["components", "pages", "styles", "app"];
// The experience route is a self-contained dark world with its own cyan ring.
// styles/studio-ui holds unchanged copies of the shared kit, whose radios move
// the ring to their label.
const EXEMPT = new Set([
  "components/pm-intelligence-world",
  "styles/studio-ui",
]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(path.join(root, dir))) {
    const rel = path.join(dir, name);
    if ([...EXEMPT].some((exempt) => rel.startsWith(exempt))) continue;
    if (statSync(path.join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
}

const files = SCANNED_DIRS.flatMap((dir) => walk(dir));
const read = (file: string) => readFileSync(path.join(root, file), "utf8");

/** Bodies of every rule whose selector list contains `:focus-visible`. */
function focusVisibleBlocks(css: string): string[] {
  const blocks: string[] = [];
  const rule = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of css.matchAll(rule)) {
    if (match[1]!.includes(":focus-visible")) blocks.push(match[2]!);
  }
  return blocks;
}

void describe("focus ring guardrail", () => {
  void it("defines the kit ring tokens once, in the primitive tokens", () => {
    const tokens = read("styles/primitives/ai-tokens.css");
    assert.match(tokens, /--focus-ring-color:\s*var\(--brand-blue\)/);
    assert.match(tokens, /--focus-ring-width:\s*2px/);
    assert.match(tokens, /--focus-ring-offset:\s*2px/);
  });

  void it("applies the ring globally and honours reduced motion", () => {
    const css = read("styles/primitives/ai-controls-content.css");
    assert.match(
      css,
      /:where\(a, button, input, select, textarea, summary, \[tabindex\]\):focus-visible/,
    );
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  });

  void it("never pairs Tailwind focus-visible:outline-none with a fainter ring", () => {
    const offenders = files
      .filter((file) => /\.(tsx|ts)$/.test(file))
      .filter((file) => read(file).includes("focus-visible:outline-none"));
    assert.deepEqual(offenders, []);
  });

  void it("never removes the outline inside a :focus-visible rule", () => {
    const offenders = files
      .filter((file) => file.endsWith(".css"))
      .filter((file) =>
        focusVisibleBlocks(read(file)).some((body) =>
          /outline:\s*(none|0)\s*;/.test(body),
        ),
      );
    // ThemeControl moves the ring from the radio to its whole option label.
    assert.deepEqual(
      offenders.filter((file) => file !== "components/ThemeControl.module.css"),
      [],
    );
  });
});
