import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import ts from "typescript";

/**
 * Finds user-visible English written directly in a component file rather than
 * taken from a copy catalog (guidelines § 4). It is a syntactic scan, so it
 * looks for the places visible text can appear in JSX:
 *
 * - JSX text with a letter in it (`<h2>Runs</h2>`);
 * - a string literal or template in a JSX child expression (`{ok ? "Yes" : "No"}`);
 * - a string literal on a visible attribute (`aria-label`, `title`, `placeholder`, …);
 * - a string literal on a visible object key (`{ label: "Status" }`), which is how
 *   column definitions, options and page headers reach the markup;
 * - the message of `window.confirm` / `confirm` / `alert`;
 * - the argument of a state setter named for a message (`setErrorMessage("…")`)
 *   and of `new Error("…")`, which Admin hooks surface as on-screen text.
 *
 * Text with no ASCII letter in it (`·`, `—`, `/`, `(`) is markup punctuation, not copy.
 * A literal that is not copy (a code token shown as data, say) can be kept with a
 * `copy-exempt: <reason>` comment on the line above it.
 */

export interface HardcodedCopyFinding {
  file: string;
  line: number;
  text: string;
  kind:
    | "jsx-text"
    | "jsx-expression"
    | "attribute"
    | "object-key"
    | "dialog"
    | "message-setter"
    | "error-message";
}

const VISIBLE_ATTRIBUTES = new Set([
  "aria-label",
  "aria-description",
  "aria-roledescription",
  "aria-valuetext",
  "alt",
  "title",
  "placeholder",
  "label",
  "subtitle",
  "description",
  "helperText",
  "hint",
  "heading",
  "caption",
  "tooltip",
  "emptyLabel",
  "emptyMessage",
  "confirmLabel",
  "cancelLabel",
  "message",
  "text",
  "summary",
  "eyebrow",
  "page",
  "loadingLabel",
  "ariaLabel",
]);

const VISIBLE_OBJECT_KEYS = new Set([
  "title",
  "subtitle",
  "label",
  "description",
  "helperText",
  "hint",
  "heading",
  "caption",
  "tooltip",
  "placeholder",
  "message",
  "summary",
  "emptyLabel",
  "emptyMessage",
  "ariaLabel",
  "eyebrow",
]);

const DIALOG_CALLEES = new Set(["confirm", "alert", "prompt"]);
const MESSAGE_SETTER = /^set[A-Z]\w*(Message|Error|Notice|Feedback)$/;
const EXEMPT_MARKER = "copy-exempt:";

const hasLetter = (value: string) => /[A-Za-z]/.test(value);

function stringValue(node: ts.Node): string | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text;
  }
  if (ts.isTemplateExpression(node)) {
    return [
      node.head.text,
      ...node.templateSpans.map((s) => s.literal.text),
    ].join("…");
  }
  return null;
}

/** String literals reachable from an expression without crossing a call or a JSX element. */
function literalsIn(node: ts.Expression): ts.Expression[] {
  if (stringValue(node) !== null) return [node];
  if (ts.isParenthesizedExpression(node)) return literalsIn(node.expression);
  if (ts.isConditionalExpression(node)) {
    return [...literalsIn(node.whenTrue), ...literalsIn(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (
      op === ts.SyntaxKind.AmpersandAmpersandToken ||
      op === ts.SyntaxKind.BarBarToken ||
      op === ts.SyntaxKind.QuestionQuestionToken ||
      op === ts.SyntaxKind.PlusToken
    ) {
      return [...literalsIn(node.left), ...literalsIn(node.right)];
    }
  }
  return [];
}

function attributeName(name: ts.JsxAttributeName): string {
  return ts.isIdentifier(name)
    ? name.text
    : `${name.namespace.text}:${name.name.text}`;
}

function propertyName(name: ts.PropertyName): string | null {
  if (ts.isIdentifier(name) || ts.isStringLiteral(name)) return name.text;
  return null;
}

export function findHardcodedCopy(
  file: string,
  source: string,
): HardcodedCopyFinding[] {
  const sf = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const findings: HardcodedCopyFinding[] = [];
  const lines = source.split("\n");
  const report = (
    node: ts.Node,
    text: string,
    kind: HardcodedCopyFinding["kind"],
  ) => {
    if (!hasLetter(text)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    if (lines[line - 1]?.includes(EXEMPT_MARKER)) return;
    findings.push({ file, line: line + 1, text: text.trim(), kind });
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      report(node, node.text, "jsx-text");
    } else if (
      ts.isJsxExpression(node) &&
      node.expression &&
      (ts.isJsxElement(node.parent) || ts.isJsxFragment(node.parent))
    ) {
      for (const lit of literalsIn(node.expression)) {
        report(lit, stringValue(lit) ?? "", "jsx-expression");
      }
    } else if (ts.isJsxAttribute(node) && node.initializer) {
      const name = attributeName(node.name);
      if (VISIBLE_ATTRIBUTES.has(name)) {
        const init = node.initializer;
        const literals = ts.isStringLiteral(init)
          ? [init]
          : ts.isJsxExpression(init) && init.expression
            ? literalsIn(init.expression)
            : [];
        for (const lit of literals) {
          report(lit, stringValue(lit) ?? "", "attribute");
        }
      }
    } else if (ts.isPropertyAssignment(node)) {
      const name = propertyName(node.name);
      if (name && VISIBLE_OBJECT_KEYS.has(name)) {
        for (const lit of literalsIn(node.initializer)) {
          report(lit, stringValue(lit) ?? "", "object-key");
        }
      }
    } else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isIdentifier(callee)
        ? callee.text
        : ts.isPropertyAccessExpression(callee) &&
            ts.isIdentifier(callee.expression) &&
            callee.expression.text === "window"
          ? callee.name.text
          : null;
      const kind =
        name && DIALOG_CALLEES.has(name)
          ? "dialog"
          : ts.isIdentifier(callee) && MESSAGE_SETTER.test(callee.text)
            ? "message-setter"
            : null;
      if (kind && node.arguments[0]) {
        for (const lit of literalsIn(node.arguments[0])) {
          report(lit, stringValue(lit) ?? "", kind);
        }
      }
    } else if (
      ts.isNewExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "Error" &&
      node.arguments?.[0]
    ) {
      for (const lit of literalsIn(node.arguments[0])) {
        report(lit, stringValue(lit) ?? "", "error-message");
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return findings;
}

export function listSourceFiles(root: string, dir: string): string[] {
  const absolute = path.join(root, dir);
  const out: string[] = [];
  for (const entry of readdirSync(absolute)) {
    const full = path.join(absolute, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listSourceFiles(root, path.join(dir, entry)));
    } else if (/\.tsx?$/.test(entry) && !entry.endsWith(".d.ts")) {
      out.push(path.join(dir, entry));
    }
  }
  return out.toSorted();
}

export function scanFiles(
  root: string,
  files: readonly string[],
): HardcodedCopyFinding[] {
  return files.flatMap((file) =>
    findHardcodedCopy(file, readFileSync(path.join(root, file), "utf8")),
  );
}
