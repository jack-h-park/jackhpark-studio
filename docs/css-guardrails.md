# CSS Guardrails

This repository enforces lightweight CSS guardrails to keep `styles/ai-design-system.css` strictly **primitive-only** (tokens, utilities, and reusable UI primitives) and to prevent fragmentation, feature leakage, and new color literals from entering component rules.

## Rules

1. **Feature keywords** (`admin`, `diagnostics`, `meta-card`, `documents`, `page-social`, `history-preview`, `preset-effects`, `allowlist`) are forbidden **only** in `styles/ai-design-system.css`. These selectors must live in feature-scoped stylesheets and be imported by their owning components.
2. **Color literals** (`#fff`, `rgba(...)`, `rgb(...)`, `hsl(...)`, `hsla(...)`) are prohibited in **component rules**.
   - **Allowed:** token definition blocks in `styles/primitives/ai-tokens.css`, which `styles/ai-design-system.css` imports (e.g., shadows, tooltip backdrops), and token-driven functions such as `color-mix(...)` or `transparent`.
   - **Disallowed:** introducing literals directly in primitives or feature CSS.
3. **Role-token consumption** is enforced in `styles/ai-design-system.css`.
   - **Disallowed outside the token block:** legacy/raw tokens such as `--ai-bg*`, `--ai-fg*`, `--ai-border*`, `--ai-surface*`, or `hsl(var(--ai-*)))`.
   - **Allowed:** `--ai-role-*`, `--ai-text*`, `--ai-accent*`, `--ai-accent-contrast`, and `--ai-shadow*`.

## Styling Layers (which tool for which job)

Components mix three styling mechanisms. Each has one job — do not solve the same problem in two layers:

1. **Tailwind utilities** — layout, spacing, and responsive behavior only (`flex`, `grid`, `gap-*`, breakpoints). No colors, shadows, or typography roles via arbitrary values.
2. **Global `ai-*` classes** (from `styles/ai-design-system.css`) — component primitives and text roles (`ai-button`, `ai-field`, `ai-label-emphasis`). This is the default for anything visual.
3. **CSS modules** — scope-limited corrections only: drawer contracts (see `docs/ui/drawer-ui-contract.md`), feature-specific layout that utilities cannot express, and per-feature composition of role tokens. Never re-implement a primitive in a module.

## Design Principles (Why these rules exist)

- **Single source of truth:** All color and interaction semantics live in tokens and shared primitives, not in per-component overrides.
- **No feature leakage:** The design system must not grow into a feature UI kit; feature styling belongs with the feature.
- **Dark mode safety:** Literal colors in component rules are the fastest way to break dark mode and theme consistency.
- **Low cognitive load:** When modifying UI behavior, engineers should only need to touch tokens or a small set of primitives.

## How to run locally

```bash
pnpm lint:css-guardrails
```

This script (`scripts/check-css-guardrails.mjs`) is also called automatically by `pnpm lint`.

## Adding a new feature CSS file

If you relocate selectors out of `ai-design-system.css` or create feature-scoped styles, add the stylesheet path (including CSS modules `*.module.css`) to `featureCssFiles` inside `scripts/check-css-guardrails.mjs` and import that stylesheet in the owning component. Feature CSS files and feature-scoped CSS modules are automatically checked for **color literals and legacy token usage** (such as raw `--ai-border-*` or `--ai-bg-*` variables) to prevent style fragmentation.

## Theme token files (exempt from color-literal rule)

Some CSS files are **theme token definitions** — they declare CSS custom properties (variables) whose values are intentionally color literals, the same as the `:root` token block in `styles/primitives/ai-tokens.css`. These files must **not** be added to `featureCssFiles` and are documented in the `themeFiles` comment in `scripts/check-css-guardrails.mjs`.

| File | Scope | Purpose |
|---|---|---|
| `styles/jp-theme.css` | `[data-theme="jp"]` | JHP Studio v1.1 Lab surface token definitions and component overrides |

**Rule:** Do not add feature-specific component selectors to theme token files. Token definitions only.


## Sample failure output

```
styles/ai-design-system.css:212 [feature-keyword] .admin-doc-preview-teaser { ... }
styles/ai-design-system.css:345 [raw-token] border-color: var(--ai-border-muted);
styles/admin-doc-preview.css:10 [color-literal] border: 1px solid #fff;
```

Each failure prints the file, line number, rule name, and offending line. Fixing or relocating the reported line removes the guardrail violation.
