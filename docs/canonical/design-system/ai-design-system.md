# AI Design System Guidelines

This document outlines the architecture and principles of the AI Design System, maintaining a clean separation between the **Style Layer** (CSS) and the **Component Layer** (React), while leveraging **Tailwind CSS** for layout and utility-first styling.

## Canonical Contract

**Status:** Canonical  
**Defines:**

- the token system (BG/text/role tokens) that powers every color, border, and interaction state.
- the primitives- vs. feature-layer separation, ensuring `styles/ai-design-system.css` remains primitive-only.
- the interaction contract (Selectable primitives, tokens, InteractionScope) that unifies hover/active states.
- the engineering conventions (Tailwind + `cn`, file naming) that keep the system consistent.
  **Invariants:**
- No raw color literals appear in primitive CSS or component styles; only role/text/accent tokens may surface.
- Interaction states are driven by shared primitives (e.g., `.ai-selectable`) and their tokens, not per-feature overrides.
- Dark mode and border/contrast expectations remain tied to the defined tokens so theme changes flow automatically.
  **Derived documents:**
- [../css-guardrails.md](../../css-guardrails.md)
- [../ui/color-audit.md](../../ui/color-audit.md)
  **Change rule:** If this contract changes, update derived docs in the same PR.

---

## 0. JHP Studio Design System — Dual-Theme Architecture (v1.1)

> **Added 2026-06-03.** This section describes the JHP Studio brand design system
> layered on top of the existing `--ai-*` token system. The two systems coexist;
> the brand system augments rather than replaces the base layer.
>
> Source of truth: `jhp-studio-design-system` design file (Claude Design export).
> CSS files:
> - `styles/jp-theme.css` — `[data-theme="jp"]` token definitions + component overrides (J·P theme)
> - `styles/primitives/ai-tokens.css` — shared `--ai-*` tokens + shared brand tokens in `:root`
> - `styles/ai-design-system.css` — entry point that imports the primitive files, `ai-tokens.css` included

### 0-A. Three Audiences, Two Themes

The app has two themes but three audiences. The theme follows the component
tree; the audience decides which shared UX rules apply.

| Surface | Routes | Theme | Applied via | Audience | Shared profile |
|---|---|---|---|---|---|
| **Public pages** | `/`, `/landing`, `/studio`, `/feed`, `/privacy`, `/[pageId]`, 404 | Notion (no `data-theme`) | `react-notion-x` + `styles/notion-brand.css` | Public visitors | Site |
| **Public chat** | `/chat` and the floating chat window on public pages | J·P (`data-theme="jp"`) | `ChatFullPage`, `ChatFloatingWindow` | Public visitors | Site |
| **Admin** | `/admin/*` | J·P (`data-theme="jp"`) | `AdminShell`, `AdminPageShell` | Owner only | Console |

Which shared rules apply to each profile is defined in workspace-governance
`docs/ux/guidelines.md` § 1 and decision D18, not here. The public chat shares
Admin's theme but not its audience: it follows the Site rules. Admin has its
own Console shell (`AdminShell`, #283), keeps its strings in the copy catalog
under `lib/ui-copy/admin` (#285), and uses the kit's component names and
props (#286).

The J·P theme is scoped to `[data-theme="jp"]` in CSS. It never bleeds into
Notion-rendered content. The floating chat window on public pages carries
`data-theme="jp"` because it is the public chat embedded in a public page.

### 0-B. Shared Brand Tokens (`:root`, available everywhere)

```css
--brand-pink:   #f06292;
--brand-purple: #b439df;
--brand-blue:   #5b8def;   /* Lab accent color */
--brand-cyan:   #4dd0e1;

--gradient-full: linear-gradient(90deg, #f06292 0%, #b439df 30%, #5b8def 60%, #4dd0e1 100%);
--gradient-mini: linear-gradient(90deg, #b439df 0%, #5b8def 50%, #4dd0e1 100%);
```

**Gradient usage rules (§3.2 of brand guide):**
- `--gradient-full` — **at most once per screen**, at first contact: logo, page header stripe, **or one** primary CTA button. Never on a card (background or border), never animated.
- `--gradient-mini` — inside interactions only: eyebrow text, active nav pill border, link hover underline. (Focus rings are solid `--brand-blue`, § 0-H.) May repeat as long as each instance is contained. It appears on hover or focus without a transition.

Where each screen spends its one full gradient:

| Screen | Full gradient | Not gradient |
|---|---|---|
| Landing page | Closing CTA button | Chain divider (hairline), pillar and work cards (border-first) |
| Admin pages | Page header stripe | Primary buttons such as Save and Run manually (default accent) |
| Every route change | — | Route progress bar (solid `--brand-blue`; near-instant under `prefers-reduced-motion`) |
| Notion pages | — | Link hover and bookmark hover use `--gradient-mini`; highlights use the Notion palette tokens (`--notion-*_background`, light and dark in `styles/site-tokens.css`) |

### 0-C. J·P Theme Token Overrides (`[data-theme="jp"]`)

Inside the J·P scope, the following `--ai-*` bridge tokens are redeclared so that
**existing components (`ai-card`, `ai-button`, `ai-table`, etc.) automatically adopt
J·P values without any JSX changes**:

| Bridge token | J·P value | Effect |
|---|---|---|
| `--ai-accent` | `var(--brand-blue)` | Buttons, links, focus rings → brand blue |
| `--ai-info/success/warning/error` | Notion-ink palette (`--accent-*`) | Status colors quieter, more editorial |
| `--ai-warning-text` | `var(--accent-warning-text)` | Warning tone used as text |
| `--ai-radius-sm/md/lg` | 6 / 10 / 14 px | All radii compact |
| `--ai-shadow-soft` | `var(--shadow-popover)` | Drawer-level elevation only |

Outside the J·P scope, `styles/primitives/ai-tokens.css` declares the same
tone and radius values in `:root` (light and dark), taken from the shared app
kit (workspace-governance `docs/ux/kit/jhp-app-theme.css`). A surface without
`data-theme="jp"` (the 404 and error pages, `AiPageChrome`) therefore shows the
same success, warning, danger, info and radii as Admin and the chat.
`test/brand-token-parity.test.ts` fails if either file drifts from the kit.

| Tone | Light | Dark | As text, light: on white / on its pill tint | As text, dark: on `#252525` / on its pill tint |
|---|---|---|---|---|
| info | `#0B6E99` | `#529CCA` | 5.67 / 4.78 | 5.09 / 4.53 |
| success | `#3B6D11` | `#97C459` | 6.21 / 4.64 | 7.56 / 4.98 |
| warning (fill, dot, border) | `#BA7517` | `#FFA344` | 3.72 / 2.96 — never text | — |
| warning text (`--accent-warning-text`) | `#8F5A0E` | `#FFA344` | 5.77 / 4.59 | 7.72 / 5.10 |
| danger | `#A32D2D` | `#FF7369` | 7.07 / 5.07 | 5.77 / 4.80 |

Pill tints are 20% of the tone (info 12%) in light mode; in dark mode info uses
8% and danger 12%, which keeps every pill label at or above 4.5:1.

Full J·P token set (neutrals, elevation, type scale, font families) is declared
inside `[data-theme="jp"]` in `styles/jp-theme.css`.
This file is imported via `styles/global.css` and is excluded from `featureCssFiles`
in `scripts/check-css-guardrails.mjs` — color literals are expected here since
it is a theme token definition file, not a component stylesheet.

### 0-D. Semantic Type Scale (J·P scope only)

Use these classes inside `[data-theme="jp"]` surfaces instead of Tailwind
`text-2xl font-semibold` combinations:

| Class | Size | Weight | Usage |
|---|---|---|---|
| `.t-display` | 40 px | 500 | Hero blocks only |
| `.t-h1` | 28 px | 500 | Page title (`PageHeader`) |
| `.t-h2` | 22 px | 500 | Section headings (20 px in Admin) |
| `.t-h3` | 18 px | 500 | Card/subsection headings (16 px in Admin) |
| `.t-body` | 14 px | 400 | Body copy |
| `.t-caption` | 12 px | 400 | Secondary text |
| `.t-eyebrow` | 11 px | 500 | Overlines — renders as `--gradient-mini` text in J·P |
| `.t-mono` | 12 px | 400 | Data, numbers (Geist Mono, tabular-nums) |

Admin (`/admin/*`) is the shared guidelines' Console profile (D9, D18): its
shell (`components/admin/layout/AdminShell.tsx`) sets `--t-h2` to 20 px and
`--t-h3` to 16 px inside its own scope, so public J·P surfaces keep the scale
above.

**Weight rule:** 400 body / 500 headings + buttons + nav / 600 logo only.
`font-semibold` (600) and `font-bold` (700) are not used for UI text.

The weight rule and the typeface are shared by every surface, not only the
J·P scope:

- **Typeface.** `pages/_app.tsx` declares `--font-geist-sans` and
  `--font-geist-mono` on `:root`, so Notion pages (`--notion-font`), the chat,
  the landing page and Admin all resolve Geist, with Pretendard and Apple SD
  Gothic Neo as the Hangul fallbacks the shared app kit uses. The App Router
  experience route sets the same variables in its own layout.
- **Notion pages.** Page titles, h1–h3, collection headers and card titles
  render at 500 (`styles/notion.css`, `styles/notion-parity.css`), overriding
  react-notion-x's 600 and the earlier 620–700 parity weights.
- **Exception: emphasis inside reading text.** Inline bold written by an
  author (Notion `b`, the chat answer's `ai-strong`) keeps 600, because it is
  content, not interface.

### 0-E. Gradient Button Variant

```tsx
<Button variant="gradient">Run manually</Button>
```

`variant="gradient"` maps to `.ai-button-gradient`. Applies `--gradient-full`
in the J·P theme; outside it, the default accent button.
**Use at most once per page** (primary CTA only).

### 0-F. Admin Theme (fixed)

Admin always renders in the J·P theme. The J·P/Legacy toggle and its
`localStorage('admin-theme')` preference were retired on 2026-11-26, because
the Legacy theme showed a second set of tones and radii for the same brand.
The Chat UI is J·P as well.

### 0-G. Application Scope Boundaries

| Component/Area | Theme | Notes |
|---|---|---|
| `AdminPageShell` | J·P (fixed) | All `/admin/*` pages |
| `ChatFullPage` | J·P (fixed) | `/chat` route |
| `ChatFloatingWindow` | J·P (fixed) | Widget on public pages |
| `NotionPage` body | Notion (fixed) | react-notion-x constraint |
| `Footer`, `NotionPageHeader` | Notion (fixed) | Shown on Notion pages |
| `AiPageChrome` chrome | `--ai-*` defaults | Wraps `/chat`; tones and radii equal J·P |
| `Page404` / `ErrorPage` | `--ai-*` defaults | Tones and radii equal J·P. `Page404` renders `ErrorPage` (404: Go home only, no code, page ID or upstream error) |

### 0-G2. Light, Dark and the Theme Control

- **One control.** Public pages carry a single theme control, `ThemeControl`,
  in the page header (`NotionPageHeader`, and `AiPageChrome` on `/chat`): a
  Display settings button that opens a System / Light / Dark radio group, as
  the shared guidelines' D15 describes for the apps. The footer no longer has
  a toggle. The button shows the icon of the current choice.
- **Model.** `lib/theme.ts` stores the choice in `localStorage('themePreference')`;
  System (no stored value) follows `prefers-color-scheme` live, Light and Dark
  stay until changed. The pre-hydration script in `pages/_document.tsx`
  resolves the same way, so the first paint is right. The earlier
  `themeOverride` and `darkMode` keys are removed on load.
- **Dark surface.** Dark Notion pages use the J·P and app-kit neutrals (D7):
  page `#191919`, raised surface (`--bg-color-1`) `#252525`. `site-tokens.css`
  declares them on `.dark` and `.dark-mode`; matching `.dark-mode` matters,
  because react-notion-x puts its own `.dark-mode` palette (a blue-grey
  `#2f3437` page) on the Notion root, which otherwise beats the inherited
  value. The dark header and mobile menu use a translucent page colour instead
  of a cool zinc tint.

### 0-H. Invariants Added by JHP Studio System

- `.t-eyebrow` in J·P scope always renders as `--gradient-mini` text. Do not apply an explicit `color:` class alongside it — the CSS specificity will fight.
- `--gradient-full` must not appear on card backgrounds. Cards use `--bg-card` (#FFF / #252525).
- The gradient never animates (per brand guide §2.8).
- No bounce, spring, or parallax animations. Motion tokens: `--ease-std`, `--dur-1..4`.
- `prefers-reduced-motion: reduce` is honoured globally (`styles/primitives/ai-controls-content.css`): every animation and transition runs for 0.01ms, once. Components do not need their own reduced-motion block unless they want a different reduced state.
- Every interactive element shows the shared app kit's focus ring on `:focus-visible`: a 2px page-coloured gap and a 2px `--brand-blue` ring (tokens `--focus-ring-color`, `--focus-ring-width`, `--focus-ring-offset`). It is drawn as an outline with an offset so a component's own `box-shadow` cannot hide it and forced-colors mode keeps it. A component may restyle the ring but never removes an outline without a replacement; react-notion-x's `.notion *:focus { outline: 0 }` is overridden in `styles/notion.css`.

### 0-I. Favicons and Product App Icons

> **Added 2026-11-14.** Brand guide §7.5 says to use the filled JHP mark for favicons and
> app icons. That still holds for the Studio and its public front door. This section
> covers the separate product apps that each run on their own host.

**Tab titles (D19).** Every tab title is `<Page> · <App>` with one separator, `·`, built by
`lib/tab-title.ts`: `publicTabTitle()` gives `<Page> · Jack H. Park Studio` on public pages
(`Ask JackGPT · Jack H. Park Studio` for `/chat`, the bare `Jack H. Park Studio` for the
home page) and `adminTabTitle()` gives `<Page> · Admin` on `/admin/*`. Link cards
(`og:title`) keep the bare page title. `test/tab-title.test.ts` rejects a hand-written title.

**Who uses which icon**

| Surface | Browser tab and home-screen icon | In-page identity |
|---|---|---|
| The Studio site and its public front door | The official JHP mark set (`public/favicon.ico`, the 16/32/48 PNGs, `apple-touch-icon.png`, the 192/512 Android icons) | The JHP mark |
| A separate product app (a dashboard or tool on its own host) | A product app icon, built as described below | The official JHP mark in the app's header or sidebar |
| A person (profile picture, byline, agent board) | Not used as an icon | The cartoon avatar |

The web manifest (`public/manifest.json`) names the site "Jack H. Park Studio", exactly as
`site.config.ts` does, and lists only icons that exist in `public/`
(`test/site-identity.test.ts`). The floating chat launcher on public pages is a chat glyph
in `--brand-blue`, not the avatar.

The cartoon avatar is never a favicon, app icon or launcher icon. Several apps sharing one icon cannot be
told apart in a tab bar, so each product app gets its own icon. All of them are built the
same way, so they still read as one family.

**How a product app icon is built**

- **Tile:** the JHP mark's own tile, filled with `--gradient-full` at about 113° (the angle
  sampled from the shipped `android-chrome-512x512.png`, which is flatter than the 135° in
  brand guide §2.4). Inset about 3% and corner radius about 17% of the canvas. No other
  gradient, and no flat tiles in a single brand stop: §3.2 keeps the four brand colors for
  the two gradients.
- **Glyph:** one white glyph from Phosphor Bold at 70% of the tile, used as published,
  never redrawn. Bold is used here instead of the 1.5px Regular outline of §6.1 because the
  JHP letterforms are heavy and Regular looks like a different family next to them at tab
  size. Each app's glyph must have a different outline from every other app's, because
  outline is what still reads at 16 px.
- **Shadow:** one soft shadow straight down, under the glyph only, color `#1a0a33`, sized
  in screen pixels:

  | Icon size | Offset | Blur | Opacity |
  |---|---|---|---|
  | 16 px | 0.7 px | 0.5 px | 55% |
  | 32 px | 1.0 px | 0.7 px | 55% |
  | 48 px | 1.2 px | 0.9 px | 40% |
  | larger | 2.0 px per 180 px | 2.5 px per 180 px | 40% |

- **Apple touch icon:** square and full-bleed. iOS applies its own mask, so a pre-rounded
  tile would show its transparent corners as black.
- **Files:** `favicon.ico` (16, 32, 48), `favicon-16x16.png`, `favicon-32x32.png`,
  `favicon-48x48.png`, `apple-touch-icon.png` (180), `android-chrome-192x192.png`,
  `android-chrome-512x512.png`, and the source `icon.svg`.

**Do not**

- Put the JHP mark inside an app icon or badge it with a glyph. At 16 px a corner badge
  shrinks to a dot and breaks the mark's clear space (§2.6). Show the mark in the app's
  header instead.
- Thicken the glyph below 48 px, or outline it instead of using the shadow. Both were
  tried: the first looks overweight, the second looks like a sticker at larger sizes.
- Use a gradient app icon inside a page that already spends its one `--gradient-full` (for
  example, a launcher page with a gradient top bar). Show the same glyph from Phosphor
  Regular in ink there.

The per-app glyph choices and the script that renders the sets live in the private
infrastructure repository that serves those apps. Each app copies its generated set into
its own static directory, and nothing links across repositories at runtime.

---

## 1. Guiding Principles (The "Why")

- **Minimalist Hierarchy**: Use typography and subtle borders instead of heavy fills to create separation.
- **Elevation & Physicality**: Components should feel tangible but light. Use `ai-shadow-soft` for subtle depth.
- **Clarity over Deco**: Visual elements (icons, badges) should always serve a functional purpose, such as indicating status or provider type.
- **Adaptive Resilience**: Design must work seamlessly in both light and dark modes via theme tokens.

---

## 2. Technical Infrastructure

### A. Tailwind CSS Integration

The design system is bridged to Tailwind via `tailwind.config.cjs`. This allows using design tokens directly as utility classes:

- **Colors**: `bg-ai-bg`, `text-ai-fg`, `border-ai-border`, `bg-ai-accent`.
- **Radii**: `rounded-ai`, `rounded-ai-sm`.
- **Shadows**: `shadow-ai-soft`.

### B. The `cn` Utility

Always use the `cn` helper (from `@/lib/utils`) for merging class names. It uses `tailwind-merge` to resolve conflicts intelligently.

```tsx
import { cn } from "@/lib/utils";
<div className={cn("p-4 border-ai-border", className)} />;
```

---

## 3. The Style Layer (Global CSS & Tokens)

The foundational styles load through `styles/ai-design-system.css`, which imports the primitive files under `styles/primitives/`; the tokens are defined in `styles/primitives/ai-tokens.css`.

### A. Design Tokens

Always use tokens instead of hardcoded values.
| Type | Example Tokens | Tailwind Equivalent |
| :--- | :--- | :--- |
| **Color** | `var(--ai-bg)`, `var(--ai-fg)` | `bg-ai-bg`, `text-ai-fg` |
| **Radius** | `var(--ai-radius-md)` | `rounded-ai` |
| **Shadow** | `var(--ai-shadow-soft)` | `shadow-ai-soft` |

### B. Global CSS Primitives

- **Typography**: `.ai-label-overline` (metadata), `.ai-helper-text` (desc), `.ai-text-muted`.
- **Interactivity**: `.focus-ring` (the shared ring; elements without the class get the same ring from the global `:focus-visible` rule), `.ai-selectable--active`.

---

### C. Interaction Management

- **InteractionScope**: A context-aware wrapper used to propagate UI states (disabled, loading, readOnly) down the component tree automatically.
  - `disabled`: Prevents all interaction and applies "greyed out" styling.
  - `loading`: Primarily for buttons; shows a spinner and prevents clicks. Also disables nested inputs.
  - `readOnly`: For inputs; prevents modification but maintains higher visibility/contrast than `disabled`.

---

### D. Selectable & Interaction Contract (Unified Model)

The design system defines a **single, shared interaction contract** for all selectable surfaces (tiles, allowlist rows, preset cards, clickable wrappers around checkboxes/toggles). This prevents per-feature hover/selected styling and guarantees consistent behavior across light and dark modes.

#### Core Concept

- **Interaction strength is owned by tokens**, not by components.
- **State behavior is owned by primitives**, not by features.
- Components opt into the contract by applying shared primitives and modifiers.

#### Contract Diagram

```mermaid
flowchart TB
  UserInput[User Interaction]

  UserInput --> Hover[Hover]
  UserInput --> Active[Selected / Active]
  UserInput --> Disabled[Disabled]

  Hover -->|token| SurfaceHover[--ai-role-surface-hover]
  Hover -->|token| BorderHover[--ai-role-border-selected]

  Active -->|token| SurfaceSelected[--ai-role-surface-selected]
  Active -->|token| BorderSelected[--ai-role-border-selected]
  Active -->|primitive| InsetRing[inset ring via box-shadow]

  Disabled -->|token| SurfaceMuted[--ai-role-surface-muted]
  Disabled -->|token| BorderMuted[--ai-role-border-muted]

  SurfaceHover --> Selectable[.ai-selectable]
  BorderHover --> Selectable

  SurfaceSelected --> SelectableActive[.ai-selectable--active]
  BorderSelected --> SelectableActive
  InsetRing --> SelectableActive

  SurfaceMuted --> SelectableDisabled[.ai-selectable--disabled]
  BorderMuted --> SelectableDisabled
```

#### Required CSS Primitives

- `.ai-selectable`
  - Baseline surface (uses `--ai-role-surface-1`)
  - Neutral border and subtle ambient shadow

- `.ai-selectable--hoverable`
  - Applies hover surface + accent border ring

- `.ai-selectable--active`
  - Applies selected surface
  - Applies accent border
  - Applies **one or more inset rings** for toggle-level clarity

- `.ai-selectable--disabled`
  - Uses muted surface and border
  - Suppresses hover and active affordances

#### Design Rules

- **Never implement hover/selected styles per feature.**
- **Never hardcode colors for interaction states.**
- All interaction contrast is adjusted by tuning:
  - `--ai-role-surface-hover`
  - `--ai-role-surface-selected`
  - `--ai-role-border-selected`

This ensures that improving or fixing interaction clarity happens in one place and automatically propagates to all selectable UI.

---

## 4. UI Primitives & Patterns (React Layer)

### A.- **Atomic Primitives** (`components/ui/`):

- `Button`, `Input`, `Select`, `Switch`, `Checkbox`: Core interactive elements that consume `InteractionScope`.
- `Tooltip`: Accessible tooltip implementation using `@radix-ui/react-tooltip`.
- `Card`, `Section`, `HeadingWithIcon`: Structural building blocks.

### B. Higher-Order Patterns

- **[card.tsx](../../../components/ui/card.tsx)**: Structural cards using `.ai-card`.
- **[meta-card.tsx](../../../components/ui/meta-card.tsx)**: **[NEW]** Diagnostic display for telemetry and guardrail data.
- **[field.tsx](../../../components/ui/field.tsx)**: Combines Label + Control + Helper text.

### C. Selection Controls (Canonical Pairing)

Every "pick one or more options" surface uses exactly one of two components, chosen by selection semantics — never by visual preference:

1. **Single choice → `SelectableTile`** (`components/shared/selectable-tile`, a `Radiobutton` wrapper). Native radio semantics: screen readers announce the group, arrow keys move between options. Density is a prop, not a different component — `variant="chip"` (compact, label-only; admin grids) or `variant="tile"` + `align="center"` (icon/description tiles; visitor-facing drawer).
2. **Multiple choice → `AllowlistTile`** (`components/admin/chat-config/AllowlistTile.tsx`). Button + `aria-pressed` with a **check-circle marker**. The check-circle is the exclusive signal for "more than one can be on"; do not add it to single-choice tiles.

Both consume the `.ai-selectable` contract (§3.D) for border/hover/active states, so the chrome stays identical across surfaces. Do not hand-roll new selection controls; extend these two.

### D. Names Shared with the Kit (shared guidelines D20)

The studio keeps its own copies of the shared UX kit's React components, but where a studio primitive plays the same part it takes the kit's name, props and tone names. Change the kit first when a shared name or prop should change.

| Studio primitive | Kit counterpart | Shared surface |
|---|---|---|
| `PageHeader` (`components/ui/page-header.tsx`) | `PageHeader` | `title`, `subtitle`, `trail`, `actions`, `className` |
| `FilterBar` (`components/ui/filter-bar.tsx`) | `FilterBar` | `layout` (`"stack"` or `"inline"`), `label` (group name for assistive technology), `className`. The studio adds an `items` list, a reset button and an active-filter count on top. |
| `StatusPill` (`components/ui/status-pill.tsx`) | none yet (tone names from guidelines § 5) | `tone`: one of the five tones; `hollow` for the `unknown` service state |

`DataTable`, `StatCard`, `DashboardStatTile` and the rest of `components/ui/` have no kit counterpart and keep their names. There is no studio `EmptyState`; admin empty states are local markup or `DataTable`'s `emptyMessage`, and the public chat's `ChatEmptyState` is a chat-specific welcome screen.

---

## 5. Naming & Engineering Conventions

### File Naming

| Target                  | Naming           | Example                |
| :---------------------- | :--------------- | :--------------------- |
| **Atomic UI Component** | `kebab-case.tsx` | `button.tsx`           |
| **Feature Component**   | `PascalCase.tsx` | `ChatMessageItem.tsx`  |
| **Global Styles**       | `kebab-case.css` | `ai-design-system.css` |

### Grounding Rules for Implementation

1.  **Utility-first for layout, tokens for visuals.** Only use `@apply` for complex component-specific logic.
2.  **No hardcoded colors.** Use tokens (`hsl(var(--ai-...))`) or `color-mix` for transparency.
3.  **Interaction over props.** Prefer `InteractionScope` for managing groups of disabled/loading/readOnly states.
4.  **Accessibility is first-class.** Always use descriptive labels and prefer the React `Tooltip` component (Radix UI) over manual `data-tooltip` implementations.

---

## 6. Color & Role Contracts (Merged)

This section captures the **surface**, **border**, **divider**, and **interaction** roles that every component should share.

### A. Surface Roles

- **Base surface**: `--ai-surface` / `bg-ai` is the default card/panel fill, `--ai-bg` is the layout background anchor.
- **Subtle surfaces**: `--ai-surface-muted`, `--ai-surface-tint`, and `--ai-bg-muted` provide layered depth without switching palettes.
- **DO**
  - Use `bg-[color:var(--ai-surface)]`, `bg-ai`, or `bg-[color-mix(in srgb,var(--ai-bg),var(--ai-border),<ratio>)]` for cards and dropdowns.
  - Layer hover/press states by blending `var(--ai-surface)` with `var(--ai-accent)` or `var(--ai-border)` using `color-mix`.
  - Prefer token-driven classes (`bg-ai-muted`, `bg-[var(--ai-bg-muted)]`) over repeating literal HSL/hex values.
- **DON’T**
  - Hardcode opaque hex strings (`#fff`, `#1f2027`, etc.) for UI surfaces.
  - Create once-off surface fills inside components; reuse the surface tokens instead of inventing new ones.

### B. Border Roles

- **Base and accent borders**: `--ai-border` is the default stroke, with `--ai-border-soft`, `--ai-border-muted`, and `--ai-border-strong` spacing the visual hierarchy.
- **DO**
  - Apply `border-[color:var(--ai-border)]`, `border-ai`, `border-[color-mix(in srgb,var(--ai-border) 70%, transparent)]`, etc.
  - Leave keyboard focus to the global `:focus-visible` ring (§ 0-H); do not add `focus-visible:outline-none` with a fainter Tailwind ring. Keep `border` widths consistent with the Tailwind tokens.
  - Favor subtle divider strokes (`--ai-divider`) for lists and sheet separators.
- **DON’T**
  - Mix custom border colors per component; we want one portable set so global themes can shift.
  - Drop in brand-specific colors (e.g., `border-color: #ff0000`) inside reusable primitives.

### C. Divider Roles

- **Separator token**: `--ai-divider` ensures vertical and horizontal separators maintain weight and opacity without clashing with backgrounds.
- **DO**
  - Use `border-[color:var(--ai-divider)]` or `bg-[color:var(--ai-divider)]` for thin splits inside panels.
  - Reserve `--ai-divider` for structural splits, not status badges.
- **DON’T**
  - Add custom `rgba`/`hsl` values for separators; they disrupt the intended contrast ratios.

### D. Interaction Roles

- **Accent colors**: `--ai-accent`, `--ai-accent-strong`, `--ai-accent-soft`, `--ai-accent-bg` power links, primary buttons, and badges.
- **Status colors**: `--ai-info`, `--ai-success`, `--ai-warning`, `--ai-error` plus their `*-muted` variants drive the info/success/warning/danger states. Text in the warning tone uses `--ai-warning-text`; `--ai-warning` is for fills, dots and borders only.
- **Tone names**: every tone prop (`StatusPill`, and the `delta.tone` of `StatCard` and `DashboardStatTile`) takes the guideline tone names `neutral`, `info`, `success`, `warning`, `danger`, typed as `Tone` from `lib/tone.ts`. The older `muted` and `error` names are retired. Each feature keeps its own table from a domain status to a tone (for example `runStatusToneMap`, `getDocumentStatusTone`).
- **Focus/hover rings**: keyboard focus uses `--focus-ring-*` (§ 0-H); `--ai-ring` and `--ai-pill-*` describe hover outlines and pill backgrounds.
- **DO**
  - Tie `hover:bg`, `active:bg`, and `text` variants to the tokens above (e.g., `hover:bg-[color-mix(in srgb,var(--ai-accent),var(--ai-bg),15%)]`).
  - Use semantic tokens like `bg-[var(--ai-error-muted)]` or `text-[var(--ai-success)]` for feedback messaging.
  - When necessary, use `color-mix` to adjust opacity while staying anchored to a base token.
- **DON’T**
  - Use standalone interaction colors (e.g., `hover:text-[#1d4ed8]`) that bypass theme tokens.
  - Re-implement accent shades per component; extend the existing tokens or add new ones to `styles/primitives/ai-tokens.css` before using them in UI code.
