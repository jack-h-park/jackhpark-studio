import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const projectRoot = process.cwd();
const aiDesignSystem = "styles/ai-design-system.css";
const primitiveCssFiles = (
  await readdir(path.join(projectRoot, "styles/primitives"))
)
  .filter((file) => file.endsWith(".css"))
  .map((file) => `styles/primitives/${file}`);
const featureCssFiles = [
  ...primitiveCssFiles,
  aiDesignSystem,
  "styles/admin-doc-preview.css",
  "styles/meta-card.css",
  "pages/admin/documents.module.css",
  "pages/admin/ingestion-preview.module.css",
  "components/admin/ingestion/DatasetSnapshotSection.module.css",
  "components/admin/ingestion/ManualIngestionPanel.module.css",
  "components/admin/ingestion/RagDocumentsOverview.module.css",
  "components/admin/ingestion/RecentRunsPanel.module.css",
  "components/admin/ingestion/SystemHealthSection.module.css",
  "components/admin/layout/admin-ingestion-shell.module.css",
  "components/admin/states/admin-states.module.css",
  "components/admin/workflow/WorkflowStep.module.css",
  "components/ui/filter-bar.module.css",
  "components/chat/settings/ChatAdvancedSettingsDrawer.module.css",
  "components/chat/settings/PresetEffectsSummary.module.css",
  "components/chat/settings/SettingsSectionOptionalOverrides.module.css",
  "components/chat/settings/SettingsSectionPresets.module.css",
  "components/landing/landing.module.css",
  "components/pm-intelligence-world/experience.module.css",
  "components/pm-intelligence-world/reset.css",
  "styles/pm-intelligence.css",
  "components/pm-intelligence-world/observatory.module.css",
  "styles/notion-mermaid.css",
  "components/ThemeControl.module.css",
];

// Theme token files — intentionally excluded from featureCssFiles.
// These files contain only CSS custom property (token) definitions and their
// scoped component overrides. Color literals are expected and correct here,
// the same as in the :root token block of ai-design-system.css.
// Do not add feature-specific component rules to these files.
const themeFiles = new Set([
  "styles/site-tokens.css", // Shared site foundation values for both router shells.
  "styles/jp-theme.css", // [data-theme="jp"] — JHP Studio v1.1 Lab surface
]);

const forbiddenKeywords = [
  "admin",
  "diagnostics",
  "meta-card",
  "documents",
  "page-social",
  "history-preview",
  "preset-effects",
  "allowlist",
];

// Color literals are forbidden outside the token section in ai-design-system.css.
// We intentionally flag literals in feature CSS too (it should remain token-driven).
// Note: we later skip hash fragments inside url(...#...) to avoid false positives.
const colorLiteralRegex = /#[0-9A-Fa-f]{3,8}\b|rgba?\(|hsla?\(/i;
const rawTokenRegex =
  /var\(--ai-(?:bg(?:-[^)]*)?|fg(?:-[^)]*)?|border(?:-[^)]*)?|surface(?:-[^)]*)?)/;

function isUrlHashFragment(line) {
  const lower = line.toLowerCase();
  const urlIdx = lower.indexOf("url(");
  if (urlIdx === -1) return false;
  const hashIdx = lower.indexOf("#", urlIdx);
  if (hashIdx === -1) return false;
  const closeIdx = lower.indexOf(")", urlIdx);
  return closeIdx !== -1 && hashIdx < closeIdx;
}

function isDirective(line) {
  const trimmed = line.trim();
  if (
    trimmed.startsWith("/*") ||
    trimmed.startsWith("*/") ||
    trimmed.startsWith("//")
  ) {
    return false;
  }
  // Skip Tailwind/layer directives; we still want to scan regular CSS.
  return (
    trimmed.startsWith("@tailwind") ||
    trimmed.includes("@apply") ||
    trimmed.includes("@layer")
  );
}

function report(errors, file, lineNum, rule, excerpt) {
  errors.push({
    file,
    line: lineNum,
    rule,
    excerpt: excerpt.trim(),
  });
}

async function checkFile(relativePath) {
  const filePath = path.resolve(projectRoot, relativePath);
  const content = await readFile(filePath, "utf8");
  const lines = content.split(/\r?\n/);

  const isAiFile =
    relativePath === aiDesignSystem || primitiveCssFiles.includes(relativePath);
  let tokenStart = -1;
  let tokenEnd = -1;

  if (isAiFile) {
    tokenStart = lines.findIndex((line) => line.includes("/* Design Tokens"));
    tokenEnd = lines.findIndex((line, index) => {
      return index > tokenStart && line.includes("/* Utilities");
    });
  }

  const errors = [];

  const inTokenSection = (index) =>
    isAiFile &&
    tokenStart >= 0 &&
    tokenEnd > tokenStart &&
    index >= tokenStart &&
    index < tokenEnd;

  lines.forEach((line, index) => {
    const lineNum = index + 1;

    const lower = line.toLowerCase();
    if (isAiFile) {
      for (const keyword of forbiddenKeywords) {
        if (lower.includes(keyword)) {
          report(
            errors,
            relativePath,
            lineNum,
            "feature-keyword",
            `${line}  // Keyword "${keyword}" not allowed in ${relativePath}`,
          );
          break;
        }
      }
    }

    if (!isDirective(line)) {
      const skipColorCheck = isAiFile && inTokenSection(index) ? true : false;

      if (!skipColorCheck && colorLiteralRegex.test(line)) {
        // Avoid flagging url(...#...) fragments (e.g., SVG filters or in-page anchors).
        if (!isUrlHashFragment(line)) {
          report(errors, relativePath, lineNum, "color-literal", line);
        }
      }

      if (isAiFile && !inTokenSection(index) && rawTokenRegex.test(line)) {
        report(errors, relativePath, lineNum, "raw-token", line);
      }
    }
  });

  return errors;
}

async function main() {
  // Guard: catch accidental addition of theme token files to featureCssFiles.
  for (const f of featureCssFiles) {
    if (themeFiles.has(f)) {
      console.error(
        `check-css-guardrails: "${f}" is a theme token file and must not be in featureCssFiles. ` +
          "Remove it — color literals are intentional in theme files.",
      );
      process.exitCode = 1;
      return;
    }
  }

  const allErrors = [];

  for (const relativePath of featureCssFiles) {
    const errors = await checkFile(relativePath);
    allErrors.push(...errors);
  }

  if (allErrors.length > 0) {
    console.error("CSS guardrail violations:");
    allErrors.forEach(({ file, line, rule, excerpt }) => {
      console.error(`${file}:${line} [${rule}] ${excerpt}`);
    });
    process.exitCode = 1;
  } else {
    console.log("CSS guardrails passed.");
  }
}

main().catch((err) => {
  console.error("Failed to run CSS guardrails:", err);
  process.exit(1);
});
