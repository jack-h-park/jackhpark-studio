# Social Card ISR Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve every page's social card from an ISR-cached App Router route
at `/social-card/<dashed uuid>`. The existing admin page refresh also
refreshes the card, and old `/api/social-image` URLs 307 to the new route.

**Architecture:** The card layout and Notion lookup move out of the Edge
route into one server module. A `force-static` Node route handler with an
empty `generateStaticParams` renders on first request, and Next stores the
result in ISR with no time-based revalidation. A malformed id gets a stored
404; any failure for a well-formed id throws, so it is never stored. Redirect rules live in a small `.mjs` module that
`next.config.js` imports.

**Tech Stack:** Next.js 15.5.28 (Pages Router plus App Router route
handlers), `next/og` `ImageResponse`, `notion-client`/`notion-utils`,
`node:test` with tsx, esbuild fixture bundling.

**Spec:** `docs/superpowers/specs/2026-12-18-social-card-isr-design.md`
(read "Design" items 1–7 and "Spike results" first).

## Global Constraints

- Card path: `/social-card/<id>`. `<id>` is a lowercase dashed UUID matching
  `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`. No other
  spelling is served.
- Route config, exactly: `runtime = "nodejs"`, `dynamic = "force-static"`,
  `dynamicParams = true`, `revalidate = false`, `preferredRegion = "iad1"`,
  `generateStaticParams()` returns `[]`.
- A malformed id (not matching the pattern) calls `notFound()` before any
  Notion read; the stored 404 is deliberate. A well-formed id that fails
  always throws: it never returns a `Response` and never calls `notFound()`,
  because Next stores both (spike result).
- Card invalidation uses `res.revalidate(path)`, never `revalidatePath`.
- Redirects are `permanent: false` (307), and `has` values are anchored with
  `^…$`.
- Card output is unchanged: 1200x630, Inter SemiBold 700 from
  `lib/fonts/inter-semibold.ts`, the same layout, cover selection and
  `getPage` options.
- No new dependencies, no ad-hoc logs (`docs/telemetry/implementation/telemetry-logging.md`),
  strict TypeScript with no `any`, English comments only for non-obvious
  invariants.
- Public repo: no machine-local paths (`pnpm lint:path-leaks`). Before
  committing any doc, run the portfolio watched-docs check from CLAUDE.md. Add
  a `Portfolio-Impact` trailer only as CLAUDE.md describes.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. `/studio` passes the compact root id and slug pages pass dashed ids. Both
   must produce the same card path (Task 2 test
   `compact and dashed spellings produce one card path`).
2. A `/studio` refresh must revalidate the root card at its dashed path, not
   skip it because the root id is compact (Task 5 test
   `studio refresh revalidates the root card`).
3. An old URL with extra query keys (`?id=<id>&utm_source=x`) must still
   redirect, and a URL whose `id` is junk must match no rule (Task 4 test
   `redirect rules match only on a well-formed id`).
4. A page with no resolvable title still renders the logo card instead of
   throwing (Task 1 test `an untitled page renders the logo card`).
5. A refresh target whose page id cannot form a card path must report
   `card_revalidation`, not succeed silently (Task 5 test
   `an unusable page id fails at the card stage`).

---

### Task 1: Extract the shared card module

**Files:**
- Create: `lib/server/social-card.tsx`
- Modify: `pages/api/social-image.tsx` (becomes a thin adapter over the module until Task 4 deletes it)
- Create: `test/helpers/social-card-fixture.ts`
- Test: `test/social-image-budget.test.ts` (entry point moves to the module)

**Interfaces:**
- Produces, from `lib/server/social-card.tsx`:
  - `class SocialCardError extends Error { readonly code: SocialCardErrorCode }`
  - `type SocialCardErrorCode = "other_workspace" | "missing_block"`
  - `getNotionPageInfo({ pageId }: { pageId: string }): Promise<NotionPageInfo>`.
    It resolves on success and throws `SocialCardError` or the Notion error
    otherwise. It no longer returns `{ type: "error" }`.
  - `renderSocialCard(pageInfo: NotionPageInfo): ImageResponse` (the JSX and
    `ImageResponse` options moved verbatim, including `StudioLogoMark`, the
    palette constants and `resolveTitleFontSize`)

- [ ] **Step 1: Extract the fixture and add the new contract tests.** Move the
  esbuild bundling and stub plugin out of `test/social-image-budget.test.ts`
  into `test/helpers/social-card-fixture.ts` as
  `bundleWithCardFixture<T>(entryPoint: string, options?: { siteConfig?: Record<string, unknown> }): Promise<T & { fixture: CardFixture }>`.
  `siteConfig` is merged into the `NEXT_PUBLIC_SITE_CONFIG` define next to
  `defaultPageCover`, and `server-only` is added to the stubbed modules as an
  empty module. Bundle `lib/server/social-card.tsx`. Change the `Bundle` type to
  `{ getNotionPageInfo(input: { pageId: string }): Promise<NotionPageInfo>; renderSocialCard(info: NotionPageInfo): Response; SocialCardError: new (...a: never[]) => Error & { code: string }; fixture: … }`.
  Rewrite the existing metadata tests to read the resolved value directly
  instead of narrowing `type === "success"`. Replace the route-render test
  with `renderSocialCard renders the selected cover, title and author at the existing card dimensions`,
  which calls `renderSocialCard(await getNotionPageInfo({ pageId }))` and
  keeps the same assertions. Add:
  - `a page from another workspace throws other_workspace`. Set
    `space_id: "33333333-3333-4333-8333-333333333333"` on the fixture block
    and bundle with
    `siteConfig: { rootNotionSpaceId: "44444444-4444-4444-8444-444444444444" }`. Assert
    `await assert.rejects(..., (err) => err.code === "other_workspace")`.
  - `a record map without the requested block throws missing_block`, with
    `fixture.recordMap.block = {}`.
  - `an untitled page renders the logo card`, with
    `recordMap({ title: "" })`. `getNotionPageInfo` resolves with
    `title === ""`, and the rendered markup contains `STUDIO`.
- [ ] **Step 2: Run the test; expect it to fail** (module not found).
  Run: `TSX_TSCONFIG_PATH=test/tsconfig.json node --import tsx --import ./test/helpers/css-stub-loader.mjs --test test/social-image-budget.test.ts`
- [ ] **Step 3: Create `lib/server/social-card.tsx`** by moving the code out
  of `pages/api/social-image.tsx`. Throw
  `new SocialCardError("missing_block", …)` where the code now throws
  `Invalid recordMap`, and `SocialCardError("other_workspace", …)` where it
  returns the 400 error object. Reduce `pages/api/social-image.tsx` to: parse
  the id as today, `await getNotionPageInfo`, and return
  `renderSocialCard(info)`. Keep its Edge `config`. The defensive
  `res.status` path disappears, so errors throw.
- [ ] **Step 4: Run the test; expect it to pass.** Same command. Also run
  `pnpm typecheck`.
- [ ] **Step 5: Commit** (`Move the social card layout and Notion lookup into a shared module`).

### Task 2: Canonical card URL helper and feed enclosure type

**Files:**
- Modify: `lib/get-social-image-url.ts`, `lib/config.ts:194-198` (drop `getSocialImage` from `api`), `pages/feed.tsx:79-86`
- Test: `test/social-card-url.test.ts`

**Interfaces:**
- Produces, from `lib/get-social-image-url.ts`, which stays importable by
  client code and must not import `lib/server/*`:
  - `SOCIAL_CARD_BASE_PATH = "/social-card"`
  - `isCanonicalSocialCardId(id: string): boolean` (the Global Constraints regex)
  - `getSocialCardPath(pageId: string | undefined): string | null`. It uses
    `parsePageId(pageId.toLowerCase(), { uuid: true })` (the `notion-utils`
    regexes are lowercase-only), then returns
    `${SOCIAL_CARD_BASE_PATH}/${id}` only when the result passes the
    predicate.
  - `getSocialImageUrl(pageId: string | undefined): string | null`, which is
    `new URL(getSocialCardPath(pageId), host)`. Import `host` from
    `@/lib/config`. Keep the existing `console.warn` catch unchanged.

- [ ] **Step 1: Write the failing tests:**
  - `compact and dashed spellings produce one card path`: `getSocialCardPath`
    of `"28299029c0b481ce8999d425287d3db6"`, of
    `"28299029-c0b4-81ce-8999-d425287d3db6"` and of the uppercase compact id
    all equal
    `"/social-card/28299029-c0b4-81ce-8999-d425287d3db6"`.
  - `getSocialImageUrl is absolute and null without an id`: the result ends
    with that path and starts with `config.host`, and
    `getSocialImageUrl(undefined) === null`.
  - `an unparseable id yields no card path`: `getSocialCardPath("fixture") === null`.
  - `the feed enclosure is declared as PNG`: read `pages/feed.tsx` as text
    and match `/type: "image\/png"/`.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement** the four exports above, and set the feed
  enclosure `type` to `"image/png"`. The pages now emit
  `/social-card/...` before Task 3 adds the route. That is fine inside the
  branch, which ships as one change.
- [ ] **Step 4: Run this task's test; expect PASS.** Run
  `pnpm typecheck`.
- [ ] **Step 5: Commit** (`Emit canonical social card URLs from one helper`).

### Task 3: Card route handler

**Files:**
- Create: `app/social-card/[id]/route.ts`
- Test: `test/social-card-route.test.ts`

**Interfaces:**
- Consumes: `getNotionPageInfo`, `renderSocialCard`, `SocialCardError` and
  `bundleWithCardFixture` (Task 1); `isCanonicalSocialCardId` (Task 2).
- Produces: `GET(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>`,
  plus the route config exports from Global Constraints.

- [ ] **Step 1: Write the failing test.** Bundle
  `app/social-card/[id]/route.ts` with `bundleWithCardFixture`, and call
  `GET(new Request(url), { params: Promise.resolve({ id }) })`. Tests:
  - `a dashed id renders the card at 1200x630`: status 200, body contains the
    fixture title, `fixture.reads` deep-equals `[pageId]`.
  - `route config stores the card without time-based revalidation`: the
    module exports `dynamic === "force-static"`, `dynamicParams === true`,
    `revalidate === false`, `runtime === "nodejs"`,
    `preferredRegion === "iad1"`, and `generateStaticParams()` deep-equals
    `[]`.
  - `malformed ids are a 404 before any Notion read`: for each of
    `"28299029c0b481ce8999d425287d3db6"`,
    `"28299029-C0B4-81CE-8999-D425287D3DB6"`,
    `"x28299029-c0b4-81ce-8999-d425287d3db6"`, `"junk"`, `GET` rejects with
    the `next/navigation` not-found error, and `fixture.reads` deep-equals
    `[]`. Stub `next/navigation` in the fixture as
    `notFound() { throw Object.assign(new Error("NEXT_HTTP_ERROR_FALLBACK;404"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }) }`,
    and assert on `digest`.
  - `well-formed failing ids throw and never return a response`: with the
    fixture's `getPage` throwing, with an empty block map, and with another
    workspace, `GET` rejects with an error whose `digest` is not the
    not-found digest.
- [ ] **Step 2: Run; expect FAIL** (entry missing). Command as in Task 1, with
  `test/social-card-route.test.ts`.
- [ ] **Step 3: Implement the handler.** Await `params`. If
  `!isCanonicalSocialCardId(id)`, call `notFound()` from `next/navigation`.
  Otherwise `return renderSocialCard(await getNotionPageInfo({ pageId: id }))`.
  Import `"server-only"` first, as the `app/api/internal/rag` handlers do. Add
  one comment on the invariant: Next stores returned failures, so only the
  never-valid malformed id may return a 404; everything else throws.
- [ ] **Step 4: Run; expect PASS.** Also run `pnpm typecheck`.
- [ ] **Step 5: Commit** (`Serve social cards from an ISR-cached route handler`).

### Task 4: Old-URL redirects and removal of the Edge route

**Files:**
- Create: `lib/social-card-redirects.mjs`
- Modify: `next.config.js` (add `async redirects()`), `instrumentation.ts:11-12` (comment), `docs/ui/color-audit.md:24` (path)
- Delete: `pages/api/social-image.tsx`
- Test: `test/social-card-redirects.test.ts`

**Interfaces:**
- Produces, from `lib/social-card-redirects.mjs` (JSDoc-typed):
  - `socialImageRedirects()`, which returns, in this order, the two rules
    proven in the spike:
    1. source `/api/social-image`, `has` query `id` =
       `^(?<id>[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$`,
       destination `/social-card/:id`
    2. same source, `has` query `id` =
       `^(?<a>[0-9a-f]{8})(?<b>[0-9a-f]{4})(?<c>[0-9a-f]{4})(?<d>[0-9a-f]{4})(?<e>[0-9a-f]{12})$`,
       destination `/social-card/:a-:b-:c-:d-:e`

    Both are `permanent: false`. There is no rule for a missing `id`.

- [ ] **Step 1: Write the failing tests.** The helper `resolve(id?: string)`
  evaluates the rules the way Next does for these cases. Take the first rule
  whose `has` regex matches the `id` value. Fill the destination with
  `replace(/:(\w+)/g, (_, k) => groups[k])`.
  - `redirect rules match only on a well-formed id`: a dashed id and a
    compact id both resolve to
    `/social-card/28299029-c0b4-81ce-8999-d425287d3db6`. `undefined`,
    `"junk"`, the uppercase compact id, and `"x"` + compact id resolve to
    `null`. Every rule's `has` key is `"id"`, so other query keys never
    affect matching.
  - `next.config redirects are the social image rules`:
    `await (await import("../next.config.js")).default.redirects()`
    deep-equals `socialImageRedirects()`.
  - `the Edge route is gone`: `existsSync("pages/api/social-image.tsx") === false`.
- [ ] **Step 2: Run; expect FAIL.**
- [ ] **Step 3: Implement.** Add the module and import it from
  `next.config.js` (`async redirects() { return socialImageRedirects(); }`).
  Delete the Edge route. In `instrumentation.ts`, change the comment to:
  middleware is the only edge code. In `docs/ui/color-audit.md`, point the
  bullet at `lib/server/social-card.tsx` without line numbers.
- [ ] **Step 4: Run all card tests; expect PASS.** Run `pnpm typecheck` and
  `node scripts/ci/build-with-notion-fixture.mjs` with `CI=true`. The build
  must exit 0 and list `○ /social-card/[id]`, and `/api/social-image` must be
  absent from the route list.
- [ ] **Step 5: Run the watched-docs check**
  (`python3 <hermes-control-plane>/gateway/scripts/portfolio-watched.py`,
  staged files) for `docs/ui/color-audit.md` and record the output. Then
  commit (`Redirect old social image URLs and remove the Edge route`).

### Task 5: Admin refresh also refreshes the card

**Files:**
- Modify: `lib/server/public-page-revalidation.ts`, `pages/api/admin/revalidate-public-page.ts`, `lib/server/admin-auth.ts:21-29`
- Test: `test/public-page-revalidation.test.ts`, `test/public-page-header-invalidation.test.ts`, `test/production-isr-budget.test.ts`

**Interfaces:**
- Consumes: `getSocialCardPath` (Task 2).
- Produces:
  - `type PublicPageRevalidationTarget = { path: string; pageId: string }`
  - `resolvePublicPageRevalidationTarget(input: unknown, canonicalPageMap: Record<string, string>, rootPageId: string): PublicPageRevalidationTarget | null`.
    `/studio` maps to `{ path: "/studio", pageId: rootPageId }`, and a slug
    maps to `{ path: "/<slug>", pageId: canonicalPageMap[slug] }`.
  - `PublicPageRefreshFailure["stage"]` gains `"card_revalidation"`, which
    is the last stage: page, then `header_invalidation` and
    `chat_invalidation` for `/studio`, then card. A card failure must never
    skip the navigation and chat invalidations. The failure shape is
    otherwise unchanged. `pageRevalidated` stays the only completion flag;
    on a `/studio` card failure the audit entry also carries the
    `cacheVerification` and `cacheInvalidation` already obtained.

- [ ] **Step 1: Write the failing tests.**
  - `test/public-page-revalidation.test.ts`: update the expected targets to
    include `pageId`, passing `"rootid"` as `rootPageId`.
  - `test/public-page-header-invalidation.test.ts`:
    - Fixture changes: the site-map stub uses
      `{ beluga: "11111111-1111-4111-8111-111111111111" }`, and a new stub
      `@/lib/config` exports
      `rootNotionPageId = "28299029c0b481ce8999d425287d3db6"` and
      `host = "https://studio.example"`. The `res.revalidate` mock throws
      when `failure === "card"` and the target starts with `/social-card/`.
    - Update every expected `events` list so the card path comes last.
      `/studio` gives
      `["/studio", "header", "chat", "/social-card/28299029-c0b4-81ce-8999-d425287d3db6"]`,
      and `/beluga` gives
      `["/beluga", "/social-card/11111111-1111-4111-8111-111111111111"]`.
    - Add `studio refresh revalidates the root card last`.
    - Add `["card", "card_revalidation", true]` to the stage table.
    - Add `a studio card failure keeps the completed header and chat work and records it`:
      status 500, events
      `["/studio", "header", "chat", <root card>]`, the exact `/studio`
      card message below, and an audit entry with
      `cacheInvalidation: "invalidation-requested"`.
    - Add `a page card failure reports the page refresh as completed`, for
      `/beluga`, with the exact page card message below.
    - Add `an unusable page id fails at the card stage`. With the slug
      mapping to `"fixture"`, the audit failure stage is
      `card_revalidation`, `pageRevalidated` is `true`, and status is 500.
    - The existing header and chat failure tests and their messages are
      unchanged; header and chat failures stop before the card stage.
  - `test/production-isr-budget.test.ts`: additionally match
    `/await res\.revalidate\(cardPath\)/` in the route source.
- [ ] **Step 2: Run the three files; expect FAIL.**
- [ ] **Step 3: Implement.** After `pageRevalidated = true` and, for
  `/studio`, after the header and chat stages, set
  `stage = "card_revalidation"`, compute
  `const cardPath = getSocialCardPath(target.pageId)`, throw
  `new Error("card path unavailable")` when it is `null`, and
  `await res.revalidate(cardPath)`. The spike showed this regenerates in the
  request and keeps the old card if regeneration fails. Pass
  `config.rootNotionPageId` to the resolver. Pass `cacheInvalidation` in the
  failure audit too. Add the card-stage messages with this exact copy, and
  leave the header and chat messages as they are:
  - `card_revalidation` on `/studio` (chat invalidation already requested): `The page and shared navigation refresh completed and the public chat cache refresh was requested, but the social card refresh was not confirmed. Check the refresh diagnostics before trying again.`
  - `card_revalidation` on any other page: `The page refresh completed, but its social card refresh was not confirmed. Check the refresh diagnostics before trying again.`

  The Admin panel (`hooks/usePublicSiteRefresh.ts`) already shows the
  server's `error` string, and its success copy in
  `lib/ui-copy/admin/ingestion-overview.ts` stays unchanged, because success
  now implies the card was refreshed too. No copy-catalog change is needed.
- [ ] **Step 4: Run the three files plus `test/public-site-refresh-ui.test.ts`
  and `test/public-refresh-response-contract.test.ts`; expect PASS.** Run
  `pnpm typecheck`.
- [ ] **Step 5: Commit** (`Refresh the page's social card with the admin page refresh`).

### Task 6: Operations doc for the card cache

**Files:**
- Create: `docs/operations/social-card-cache.md`
- Modify: `docs/operations/README.md` (add a "Read First" entry)

- [ ] **Step 1: Write the doc** in the tone of
  `docs/operations/public-chat-cdn-cache.md`: scope and evidence labels,
  then a response-boundary table (canonical id → ISR, stored until a refresh
  or the next deployment; any failure → thrown 500 `private, no-store`, not
  stored; old URL → 307 with the query carried). Then cover the manual
  refresh path (one Admin refresh regenerates the card inside the request;
  on failure the old card stays and the panel shows the card-stage message;
  do not repeat the action to check it), the accepted staleness trade-off,
  the local-only spike evidence, and the production checks still open (from
  the spec's "Spike results"). It must not name people.
- [ ] **Step 2: Verify.** Run `pnpm lint:path-leaks` and
  `node scripts/check-doc-integrity.mjs`. Run the watched-docs check for both
  files, and follow CLAUDE.md on its output.
- [ ] **Step 3: Commit** (`Document the social card cache and refresh path`).

### Task 7: Final gate

- [ ] `pnpm test:unit`: all pass.
- [ ] `pnpm typecheck`: no errors.
- [ ] `pnpm exec eslint` on every changed `.ts`, `.tsx`, `.js` and `.mjs`
  file: no errors.
- [ ] `pnpm lint:path-leaks`: `Path-leak guardrail passed.`
- [ ] `pnpm check:server-only-pages`: passes (CI runs it; no `server-only`
  may land under `pages/`).
- [ ] `pnpm lint:css-guardrails`: only if CSS changed (none is expected).
- [ ] `CI=true node scripts/ci/build-with-notion-fixture.mjs`: exit 0, and
  `○ /social-card/[id]` is in the route table.
- [ ] Local redirect check (local-only evidence). Run `pnpm start --port 3127`
  after checking the port is free, then `curl -sI`:
  - `/api/social-image?id=28299029c0b481ce8999d425287d3db6` gives 307 with
    `location: /social-card/28299029-c0b4-81ce-8999-d425287d3db6?id=…`
  - `?id=<dashed id>` gives 307 to the same dashed path
  - `/api/social-image` and `?id=junk` give 404

  Run the card checks only with Notion pointed at a local fixture or stub,
  never live Notion:
  - a card is a 200 1200x630 PNG, then a HIT
  - a malformed id is a 404, then a HIT
  - a well-formed unknown id is a 500 twice, with the handler re-run
  - `res.revalidate` through the admin route, if it can be exercised
    without real credentials

  Stop the server afterwards.
- [ ] Record the production checks from the spec's "Verification" and
  "Spike results" in the PR body as post-merge items. Do not run them before
  merge, because previews are skipped.
