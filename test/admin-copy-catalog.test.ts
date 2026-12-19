import assert from "node:assert/strict";
import path from "node:path";
import test, { describe } from "node:test";

import { adminCatalog } from "@/lib/ui-copy/admin";
import {
  adminLangCookie,
  adminLocaleFromCookieHeader,
  isAdminPath,
  parseAdminLocale,
} from "@/lib/ui-copy/admin/locale";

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
  // Admin-only pieces that live under components/ui.
  "components/ui/error-log-details-drawer.tsx",
  "components/ui/error-log-list.tsx",
  "components/ui/error-log-summary.tsx",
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
      "Move these strings into lib/ui-copy/admin and read them with useAdminCopy().",
    );
  });

  void test("every catalog leaf is a non-empty string or a function, in both languages", () => {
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
    walk(adminCatalog.en, "en");
    walk(adminCatalog.ko, "ko");
    assert.deepEqual(problems, []);
  });

  void test("Korean has the same keys and function arities as English", () => {
    const problems: string[] = [];
    const walk = (en: unknown, ko: unknown, at: string) => {
      if (typeof en === "function") {
        if (typeof ko !== "function") problems.push(`${at}: not a function`);
        else if (ko.length !== en.length) problems.push(`${at}: arity`);
        return;
      }
      if (typeof en === "string") {
        if (typeof ko !== "string") problems.push(`${at}: not a string`);
        return;
      }
      const enNode = en as Record<string, unknown>;
      const koNode = (ko ?? {}) as Record<string, unknown>;
      for (const key of Object.keys(koNode)) {
        if (!(key in enNode)) problems.push(`${at}.${key}: only in ko`);
      }
      for (const key of Object.keys(enNode)) {
        walk(enNode[key], koNode[key], `${at}.${key}`);
      }
    };
    walk(adminCatalog.en, adminCatalog.ko, "");
    assert.deepEqual(problems, []);
  });

  void test("the English catalog holds no Korean", () => {
    const hangul = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
    const found: string[] = [];
    for (const [at, text] of renderedLeaves(adminCatalog.en, "")) {
      if (hangul.test(text)) found.push(`${at}: ${text}`);
    }
    assert.deepEqual(found, []);
  });

  void test("no Korean particle follows an interpolated value (guidelines § 4)", () => {
    // A value rendered as "§" must never be followed directly by a particle:
    // "{name}이" reads wrong for half the names it can hold.
    const particle = /§[이가을를은는과와의로으에도만]/;
    const found: string[] = [];
    for (const [at, text] of renderedLeaves(adminCatalog.ko, "")) {
      if (particle.test(text)) found.push(`${at}: ${text}`);
    }
    assert.deepEqual(found, []);
  });
});

void describe("Admin language preference (D1, D16)", () => {
  void test("an absent or unknown jhp_lang cookie means English", () => {
    assert.equal(adminLocaleFromCookieHeader(undefined), "en");
    assert.equal(adminLocaleFromCookieHeader("other=1"), "en");
    assert.equal(adminLocaleFromCookieHeader("jhp_lang=fr"), "en");
    assert.equal(adminLocaleFromCookieHeader("a=1; jhp_lang=ko"), "ko");
    assert.equal(adminLocaleFromCookieHeader("jhp_lang= KO "), "ko");
    assert.equal(parseAdminLocale(null), "en");
  });

  void test("only Admin routes are Admin paths", () => {
    assert.equal(isAdminPath("/admin"), true);
    assert.equal(isAdminPath("/admin/ingestion"), true);
    assert.equal(isAdminPath("/administrator"), false);
    assert.equal(isAdminPath("/chat"), false);
    assert.equal(isAdminPath("/"), false);
    assert.equal(isAdminPath("/[pageId]"), false);
  });

  void test("the radio writes a root-path cookie Admin's data requests carry", () => {
    assert.match(adminLangCookie("ko"), /^jhp_lang=ko; path=\/; /);
  });
});

/**
 * Every leaf as rendered text: strings as they are, functions called with
 * "§" for each argument. A function that needs another argument type (a list)
 * is skipped.
 */
function* renderedLeaves(
  node: unknown,
  at: string,
): Generator<[string, string]> {
  if (typeof node === "string") {
    yield [at, node];
    return;
  }
  if (typeof node === "function") {
    try {
      const out: unknown = (node as (...args: unknown[]) => unknown)(
        ...Array.from({ length: node.length }, () => "§"),
      );
      if (typeof out === "string") yield [at, out];
    } catch {
      // Not callable with a placeholder string.
    }
    return;
  }
  if (node && typeof node === "object") {
    for (const [key, child] of Object.entries(node)) {
      yield* renderedLeaves(child, at ? `${at}.${key}` : key);
    }
  }
}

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
