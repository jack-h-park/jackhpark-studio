import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test, { describe } from "node:test";

import type { NextRouter } from "next/router";
import type { ReactElement } from "react";
import { JSDOM } from "jsdom";
import { RouterContext } from "next/dist/shared/lib/router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { AdminPageShell } from "@/components/admin/layout/AdminPageShell";
import {
  ADMIN_SECTIONS,
  AdminShell,
} from "@/components/admin/layout/AdminShell";
import { PageHeader } from "@/components/ui/page-header";
import {
  EMPTY_VALUE,
  formatCharacterCount,
  formatCharacterSize,
  formatClockTime,
  formatCount,
  formatDay,
  formatDuration,
  formatTimestamp,
  parseTimestamp,
} from "@/lib/admin/format";
import { adminCatalog } from "@/lib/ui-copy/admin";
import AdminSignInPage from "@/pages/admin/sign-in";

const en = adminCatalog.en;
const repoRoot = path.resolve(import.meta.dirname, "..");
const dom = new JSDOM("<!doctype html><html><body></body></html>");

const noop = () => {};
const pad = (n: number) => String(n).padStart(2, "0");

function fakeRouter(query: NextRouter["query"] = {}): NextRouter {
  return {
    pathname: "/admin/ingestion",
    asPath: "/admin/ingestion",
    query,
    events: { on: noop, off: noop, emit: noop },
  } as unknown as NextRouter;
}

function render(element: ReactElement, router = fakeRouter()): Element {
  const host = dom.window.document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <RouterContext.Provider value={router}>{element}</RouterContext.Provider>,
  );
  return host;
}

function text(node: Element | null | undefined): string {
  return (node?.textContent ?? "").replaceAll(/\s+/g, " ").trim();
}

void describe("Admin Console shell (item 19, D18)", () => {
  const shell = render(
    <AdminShell section="documents" page="Documents">
      <p>content</p>
    </AdminShell>,
  );

  void test("renders without the public Notion header and footer", () => {
    assert.equal(shell.querySelector(".notion-header"), null);
    assert.equal(shell.querySelector(".notion"), null);
    assert.equal(shell.querySelector("footer"), null);
    assert.equal(
      shell.querySelector('[data-theme="jp"][data-admin-console]') !== null,
      true,
    );
  });

  void test("breadcrumb is mark › Admin › page, with the page marked current", () => {
    const crumbs = shell.querySelector('nav[aria-label="Breadcrumb"]');
    assert.ok(crumbs);
    const items = [...crumbs.querySelectorAll("li")];
    assert.equal(items.length, 3);
    const markLink = items[0]?.querySelector("a");
    assert.equal(markLink?.getAttribute("href"), "/");
    assert.ok(markLink?.querySelector("img"));
    assert.equal(text(items[1]), "Admin");
    assert.equal(
      items[1]?.querySelector("a")?.getAttribute("href"),
      "/admin/ingestion",
    );
    assert.equal(text(items[2]), "Documents");
    assert.equal(
      items[2]?.querySelector('[aria-current="page"]') !== null,
      true,
    );
  });

  void test("has display settings and Sign out, and no Apps disclosure", () => {
    const buttons = [...shell.querySelectorAll("header button")].map(
      (button) => button.getAttribute("aria-label") ?? text(button),
    );
    assert.ok(buttons.some((label) => label.startsWith("Display settings")));
    assert.ok(buttons.includes("Sign out"));
    assert.ok(!buttons.some((label) => /apps/i.test(label)));
    assert.doesNotMatch(text(shell), /\bApps\b/);
  });

  void test("sections form one nav row with aria-current, never a tablist", () => {
    const sections = shell.querySelector('nav[aria-label="Admin sections"]');
    assert.ok(sections);
    const links = [...sections.querySelectorAll("a")];
    assert.deepEqual(
      links.map((link) => text(link)),
      ADMIN_SECTIONS.map((section) => en.shell.sections[section.labelKey]),
    );
    const current = links.filter((link) => link.hasAttribute("aria-current"));
    assert.equal(current.length, 1);
    assert.equal(text(current[0]), "Documents");
    assert.equal(current[0]?.getAttribute("aria-current"), "page");
    assert.equal(shell.querySelector('[role="tablist"]'), null);
    assert.equal(shell.querySelector('[role="tab"]'), null);
    assert.equal(shell.querySelector("[aria-selected]"), null);
  });

  void test("a detail page marks its section as the location, not the page", () => {
    const detail = render(
      <AdminShell
        section="documents"
        page="Document details"
        sectionIndex={false}
      >
        <p>detail</p>
      </AdminShell>,
    );
    const current = detail.querySelector(
      'nav[aria-label="Admin sections"] [aria-current]',
    );
    assert.equal(current?.getAttribute("aria-current"), "true");
  });

  void test("no Admin page or component renders the old navs or a tablist", () => {
    const files = [
      ...walk(path.join(repoRoot, "pages/admin")),
      ...walk(path.join(repoRoot, "components/admin")),
    ].filter((file) => file.endsWith(".tsx"));
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      assert.doesNotMatch(
        source,
        /AiPageChrome|AdminTopNav|IngestionSubNav/,
        file,
      );
      assert.doesNotMatch(source, /role="tab(list)?"/, file);
    }
  });
});

void describe("page header (item 22)", () => {
  void test("is a plain header: no card, overline or icon, and the title wraps", () => {
    const host = render(
      <PageHeader
        title="A very long page title that must wrap instead of being cut off"
        subtitle="What does this page help you decide?"
        actions={<button type="button">Act</button>}
      />,
    );
    const header = host.querySelector("header");
    assert.ok(header);
    assert.equal(host.querySelector(".ai-card, .ai-page-header-card"), null);
    assert.equal(host.querySelector(".t-eyebrow, .ai-label-overline"), null);
    assert.equal(host.querySelector("svg"), null);
    const h1 = host.querySelector("h1");
    assert.ok(h1);
    assert.doesNotMatch(h1.className, /truncate/);
    assert.equal(
      text(host.querySelector("p")),
      "What does this page help you decide?",
    );
    assert.equal(text(host.querySelector("button")), "Act");
  });

  void test("AdminPageShell puts the header inside the Console shell", () => {
    const host = render(
      <AdminPageShell
        section="ingestion"
        page="Ingestion"
        header={{ title: "Ingestion", subtitle: "Is the corpus healthy?" }}
      >
        <p>body</p>
      </AdminPageShell>,
    );
    const main = host.querySelector("main");
    assert.ok(main);
    assert.equal(text(main.querySelector("h1")), "Ingestion");
    assert.equal(host.querySelectorAll("h1").length, 1);
  });

  void test("every Admin page subtitle asks the page's question", () => {
    for (const file of [
      "lib/ui-copy/admin/ingestion-overview.ts",
      "lib/ui-copy/admin/documents.ts",
      "lib/ui-copy/admin/interview-bank.ts",
      "lib/ui-copy/admin/chat-config.ts",
    ]) {
      const source = readFileSync(path.join(repoRoot, file), "utf8");
      assert.doesNotMatch(source, /overline:|PageHeaderCard/, file);
      const question = /(?:PAGE_QUESTION =|subtitle:)\s*"([^"]+)"/.exec(source);
      assert.ok(question, `${file} declares a subtitle`);
      assert.match(question[1] ?? "", /\?$/, `${file} subtitle is a question`);
    }
  });
});

void describe("Admin formatter set (item 20)", () => {
  void test("zone-less server timestamps are parsed as UTC", () => {
    assert.equal(
      parseTimestamp("2026-12-03 10:05:00").toISOString(),
      "2026-12-03T10:05:00.000Z",
    );
    assert.equal(
      parseTimestamp("2026-12-03T10:05:00.123456").toISOString(),
      "2026-12-03T10:05:00.123Z",
    );
    assert.equal(
      parseTimestamp("2026-12-03T10:05:00+09:00").toISOString(),
      "2026-12-03T01:05:00.000Z",
    );
    assert.equal(
      parseTimestamp("2026-12-03 10:05:00+00").toISOString(),
      "2026-12-03T10:05:00.000Z",
    );
    assert.equal(
      parseTimestamp("2026-12-03T10:05:00Z").toISOString(),
      "2026-12-03T10:05:00.000Z",
    );
  });

  void test("timestamps read YYYY-MM-DD HH:mm in local time", () => {
    assert.equal(
      formatTimestamp(new Date(2026, 0, 2, 3, 4)),
      "2026-01-02 03:04",
    );
    const utc = "2026-07-15 23:30:00";
    const local = new Date(Date.UTC(2026, 6, 15, 23, 30));
    assert.equal(
      formatTimestamp(utc),
      `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())} ${pad(local.getHours())}:${pad(local.getMinutes())}`,
    );
    assert.match(formatTimestamp(utc), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    assert.match(formatClockTime(utc), /^\d{2}:\d{2}:\d{2}$/);
  });

  void test("a date with no time never shifts by a day", () => {
    assert.equal(formatDay("2026-03-01"), "2026-03-01");
  });

  void test("missing values are an em dash, never --", () => {
    for (const value of [
      formatTimestamp(null),
      formatTimestamp(undefined),
      formatTimestamp(""),
      formatTimestamp("not a date"),
      formatDay(null),
      formatClockTime(null),
      formatDuration(null, en),
      formatDuration(-1, en),
      formatCount(null),
      formatCount(Number.NaN),
      formatCharacterSize(null, en),
      formatCharacterSize(0, en),
      formatCharacterCount(undefined, en),
    ]) {
      assert.equal(value, EMPTY_VALUE);
    }
    assert.equal(EMPTY_VALUE, "—");
  });

  void test("durations and counts are explicit about zero", () => {
    assert.equal(formatDuration(0, en), "0s");
    assert.equal(formatDuration(65_000, en), "1m 5s");
    assert.equal(formatCount(12_345), "12,345");
  });

  void test("corpus size is labelled in characters, not bytes", () => {
    assert.equal(formatCharacterSize(950, en), "950 chars");
    assert.equal(formatCharacterSize(12_345, en), "12.3K chars");
    assert.equal(formatCharacterSize(1_250_000, en), "1.3M chars");
    assert.equal(formatCharacterCount(12_345, en), "12,345 chars");
    assert.doesNotMatch(formatCharacterSize(5_000_000, en), /\b(K|M|G)?B\b/);
  });

  void test("Admin code never calls toLocale*() without a locale or prints --", () => {
    const files = [
      ...walk(path.join(repoRoot, "pages/admin")),
      ...walk(path.join(repoRoot, "components/admin")),
      ...walk(path.join(repoRoot, "lib/admin")),
    ].filter((file) => /\.tsx?$/.test(file));
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      assert.doesNotMatch(source, /toLocale(Date|Time)?String\(\s*\)/, file);
      assert.doesNotMatch(source, /return "--"|>--</, file);
    }
  });
});

void describe("Console type scale and cards (items 23, 25)", () => {
  const shellCss = readFileSync(
    path.join(repoRoot, "components/admin/layout/admin-shell.module.css"),
    "utf8",
  );
  const jpTheme = readFileSync(
    path.join(repoRoot, "styles/jp-theme.css"),
    "utf8",
  );

  void test("Admin uses section 20 px and subsection 16 px, scoped to its shell", () => {
    assert.match(
      shellCss,
      /\[data-theme="jp"\]\.shell\s*\{[^}]*--t-h2:\s*20px/,
    );
    assert.match(
      shellCss,
      /\[data-theme="jp"\]\.shell\s*\{[^}]*--t-h3:\s*16px/,
    );
  });

  void test("public J·P surfaces keep the studio scale", () => {
    assert.match(jpTheme, /--t-h2:\s*22px/);
    assert.match(jpTheme, /--t-h3:\s*18px/);
  });

  void test("Admin data cards are border-first, without a shadow", () => {
    assert.match(shellCss, /:global\(\.ai-card\)\s*\{[^}]*box-shadow:\s*none/);
  });

  void test("nav, Sign out and display settings meet the 24 px target", () => {
    for (const rule of ["sectionLink", "barButton", "crumbLink"]) {
      const block =
        new RegExp(`\\.${rule}\\s*\\{([^}]*)\\}`).exec(shellCss)?.[1] ?? "";
      const height = /min-height:\s*(\d+)px/.exec(block)?.[1];
      assert.ok(height && Number(height) >= 24, `${rule} min-height >= 24px`);
    }
    assert.match(
      shellCss,
      /\.theme :global\(button\)\s*\{[^}]*min-height:\s*32px/,
    );
  });
});

void describe("sign-in card (item 24)", () => {
  void test("says Admin is owner-only and keeps Google sign-in", () => {
    const host = render(<AdminSignInPage />);
    assert.match(text(host), /owner only/);
    assert.equal(text(host.querySelector("button")), "Continue with Google");
    assert.equal(host.querySelector('[role="alert"]'), null);
  });

  void test("a refused account is told why", () => {
    const host = render(
      <AdminSignInPage />,
      fakeRouter({ error: "AccessDenied" }),
    );
    assert.match(text(host.querySelector('[role="alert"]')), /not the owner/);
  });
});

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}
