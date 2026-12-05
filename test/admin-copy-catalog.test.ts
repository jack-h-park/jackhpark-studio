import assert from "node:assert/strict";
import path from "node:path";
import test, { describe } from "node:test";

import { adminCopy } from "@/lib/ui-copy/admin";

import {
  findHardcodedCopy,
  listSourceFiles,
  scanFiles,
} from "./helpers/hardcoded-copy";

const repoRoot = path.resolve(import.meta.dirname, "..");

/**
 * Admin's markup and the hooks that feed it text. Their user-visible strings
 * live in lib/ui-copy/admin (shared UX guidelines § 4).
 */
const ADMIN_SOURCES = [
  ...listSourceFiles(repoRoot, "components/admin"),
  ...listSourceFiles(repoRoot, "pages/admin"),
  "hooks/use-admin-chat-config.ts",
  "hooks/useManualIngestion.ts",
  "hooks/usePublicSiteRefresh.ts",
  "hooks/useRecentRuns.ts",
  "lib/admin/read-failures.ts",
];

void describe("Admin copy catalog (guidelines § 4)", () => {
  void test("no Admin source renders a hard-coded user-visible string", () => {
    const findings = scanFiles(repoRoot, ADMIN_SOURCES);
    assert.deepEqual(
      findings.map((f) => `${f.file}:${f.line} [${f.kind}] ${f.text}`),
      [],
      "Move these strings into lib/ui-copy/admin and read them from adminCopy.",
    );
  });

  void test("every catalog leaf is a non-empty string or a function", () => {
    const problems: string[] = [];
    const walk = (node: unknown, at: string) => {
      if (typeof node === "function") return;
      if (typeof node === "string") {
        if (node.trim() === "") problems.push(`${at}: empty`);
        if (node !== node.trim()) problems.push(`${at}: padded with spaces`);
        return;
      }
      if (node && typeof node === "object") {
        for (const [key, child] of Object.entries(node)) {
          walk(child, at ? `${at}.${key}` : key);
        }
        return;
      }
      problems.push(`${at}: ${typeof node}`);
    };
    walk(adminCopy, "");
    assert.deepEqual(problems, []);
  });
});

const scan = (source: string) =>
  findHardcodedCopy("fixture.tsx", source).map((f) => `${f.kind}:${f.text}`);

void describe("hard-coded copy scanner", () => {
  void test("finds each place visible text can be written", () => {
    assert.deepEqual(
      scan(`
        const columns = [{ key: "a", label: "Status" }];
        export function A({ ok }: { ok: boolean }) {
          setErrorMessage("Enter a URL.");
          if (!window.confirm(\`Delete \${1}?\`)) throw new Error("Failed to delete.");
          return (
            <div aria-label="Runs" className="ai-card" title={ok ? "Fine" : "Broken"}>
              Recent runs
              {ok ? "Yes" : "No"}
              <input placeholder="Search" type="text" />
            </div>
          );
        }
      `),
      [
        "object-key:Status",
        "message-setter:Enter a URL.",
        "dialog:Delete …?",
        "error-message:Failed to delete.",
        "attribute:Runs",
        "attribute:Fine",
        "attribute:Broken",
        "jsx-text:Recent runs",
        "jsx-expression:Yes",
        "jsx-expression:No",
        "attribute:Search",
      ],
    );
  });

  void test("ignores punctuation, non-visible attributes and exempted lines", () => {
    assert.deepEqual(
      scan(`
        export function B() {
          return (
            <p className="t-meta" data-state="ok" role="status">
              {" · "}—{"/"}
              {/* copy-exempt: a code token shown as data */}
              {"JSON"}
            </p>
          );
        }
      `),
      [],
    );
  });
});
