# Social Card ISR Design

## Intent

Stop paying function CPU every time a link crawler fetches a page's social
card. Today every public page's `og:image`, `twitter:image`, BlogPosting
JSON-LD `image` and RSS enclosure point at `/api/social-image?id=<pageId>`
(`lib/get-social-image-url.ts`, called from `components/PageHead.tsx` and
`pages/feed.tsx`). That route (`pages/api/social-image.tsx`) is an Edge
function pinned to `iad1`. On every request that misses the CDN it reads the
page from Notion, sends a HEAD request to validate the cover image, and
renders a 1200x630 PNG with `next/og`.

The cards rarely change, yet nearly every crawler request runs the function,
because the CDN does not keep the response until the crawler comes back. The
fix is to store the rendered card in the durable ISR cache, which serves a hit
without running a function, and to keep the existing manual refresh as the way
to update it.

## Goals

- A repeat request for a card already generated in the current production
  deployment is served without a function invocation, however long after the
  first request it arrives (within the ISR 31-day unaccessed limit).
- The admin "refresh public page" action also refreshes that page's card.
- Every URL already shared keeps returning the correct card.
- Card output (layout, font, title, author, cover selection) is unchanged.

## Non-goals

- Changing the card design, the page ISR window (six hours,
  `lib/server/public-page-isr.ts`), or the `/chat` CDN policy.
- Pre-rendering cards at build time (approach B, deferred).
- The landing page `/`, which uses the static `public/og/landing.png`.

## Anti-goals

- Losing manual-refresh freshness: after a refresh the next card request must
  regenerate.
- Restricting crawlers (user-agent blocking, rate limits, firewall rules).
- Adding a storage service, token or dependency.
- Breaking links already shared, whose metadata crawlers cached with the old
  URL.

## Constraints

- Next.js 15.5 (`next@15.5.28`), mostly Pages Router; App Router is used today
  only for `app/(experience)` and the `app/api/internal/rag/*/route.ts`
  handlers (plain `export async function GET(request: Request)` with
  `NextResponse`, `import "server-only"`).
- Vercel free plan: 4 Active CPU-hours per 30 days (480 s/day on average).
  Exceeding it pauses the deployment. ISR reads and writes also count against
  plan allowances. The 2026-09-20 usage-recovery design records ISR Writes
  over their allowance at that time.
- Preview deployments are skipped (`vercel.json` `ignoreCommand`), so every
  production check happens after a merge.
- CI builds against a local Notion fixture
  (`scripts/ci/build-with-notion-fixture.mjs`). The fixture answers only
  `loadPageChunk` and fails the build on any other request, so the build must
  not render cards.
- `middleware.ts` matches only `/admin/:path*` and `/api/admin/:path*`.
- Logging follows `docs/telemetry/implementation/telemetry-logging.md` and
  `docs/telemetry/langfuse-guide.md`.

## Evidence

- **Measurement** (Vercel observability, production, a 6-day window on the
  free plan): the route used about 73 s/day of function CPU from about 78
  invocations/day. About 62 of those were cold starts, at about 1.05 s each,
  against about 0.46 s for a warm run. One social-network link crawler causes
  about 60 of the cold starts per day, and it requests a given card again no
  sooner than about 19 hours later.
- **Measurement** (cache retention experiment on production, one deployment,
  each card requested once to seed and exactly once more later): a card was a
  CDN HIT at 51 minutes, and a MISS at 63 minutes and at about 20 hours (three
  cards). The response declares a one-year lifetime: the `next/og` default
  header is `cache-control: public, immutable, no-transform, max-age=31536000`.
- **Documented** (Vercel docs, CDN cache and ISR pricing pages): the CDN cache
  is best-effort with no guaranteed retention, typically minutes to hours.
  `s-maxage` sets how long a response counts as fresh, not how long a region
  keeps it. The ISR cache is durable: it keeps content until revalidated or
  unaccessed for 31 days, a hit is served without running the function, and
  it is scoped to a deployment (each new deployment starts its own).
- **Conclusion**: CDN headers cannot remove this cost, because the entries are
  gone long before the crawler returns.
- **Estimate**: on the free plan the cards cost roughly 85 s/day once
  per-instance startup overhead is included, about 18% of the 480 s/day
  average allowance.

## Approaches considered

**A. ISR-cached App Router route handler (chosen).** Described below. It adds
no new service and keeps the manual refresh as the freshness path.

**B. A, plus rendering every sitemap card at build** through
`generateStaticParams`. Deferred. It would make the first crawler request
after a deploy a hit as well. The cost is one extra Notion fetch and cover
HEAD per page per build, longer builds, and a CI fixture that would need to
answer card reads. Add it only if the measured deploy-day regeneration turns
out to be material. Nothing in A has to be undone: `generateStaticParams`
starts returning ids instead of `[]`.

**C. Object storage keyed by a hash of the card inputs.** Rejected. It adds a
service, a token and a dependency. On the free plan, exceeding the storage
allowance disables the store for 30 days, which would break every card at
once.

**D. Rewrite old URLs instead of redirecting them.** Kept as the fallback.
A `beforeFiles` rewrite from `/api/social-image?id=…` to `/social-card/:id`
served the stored entry under `next start` in the spike. It avoids the 307
hop and the carried `?id=` query, and keeps the old URL working for clients
that do not follow image redirects. The cost is that the old URL stays live
as a second address. Switch to it if production shows either of two things:
crawlers not following the redirect, or the carried query producing a
separate cache entry that a refresh does not clear. Both can only be checked
on production.

## Design

1. **Route.** Add an App Router GET handler at
   `app/social-card/[id]/route.tsx` on the Node.js runtime
   (`export const runtime = "nodejs"`). Do not use `/og/...`, because
   `public/og/` already holds static files. Move the card layout
   (`StudioLogoMark`, palette, `resolveTitleFontSize`, the JSX tree), the
   font import (`lib/fonts/inter-semibold.ts`) and `getNotionPageInfo` with
   its image helpers out of `pages/api/social-image.tsx` into a shared server
   module (for example `lib/server/social-card.tsx`). The handler then only
   validates the id, calls the module and returns its `ImageResponse`. Code is
   moved, not duplicated. Set `preferredRegion` to `iad1` to keep the current
   placement, unless a measurement shows the project default region is closer to
   Notion.
2. **ISR storage.** `export const dynamic = "force-static"`,
   `export const dynamicParams = true`, and `generateStaticParams` returning
   `[]`. Nothing renders at build, so the CI fixture build makes no extra
   Notion calls. An unknown id is generated on its first request and stored.
3. **No time-based revalidation** (`export const revalidate = false`). With
   any window shorter than the crawler's revisit interval (about 19 hours or
   more), each revisit would serve the stale card and regenerate it in the
   background: one function run per revisit, which saves nothing. Freshness
   comes from two places instead:
   - (a) the admin refresh. `pages/api/admin/revalidate-public-page.ts`
     revalidates the page path and then the card path
     `/social-card/<canonical id>`. The resolver in
     `lib/server/public-page-revalidation.ts` returns only `{ path }`, so
     extend it to also return the page id: `canonicalPageMap[slug]` for a
     slug, and `rootNotionPageId` for `/studio`. Give card invalidation its
     own failure stage (for example `card_revalidation`) in
     `PublicPageRefreshFailure`, so a card failure after a successful page
     refresh is reported as a partial result, as the header and chat stages
     are today. Make it the last stage: page, then header and chat for
     `/studio`, then card. Card regeneration reads Notion and fetches the
     cover, so it can fail for reasons that have nothing to do with the page.
     Placed before the header and chat stages, such a failure would skip the
     navigation and chat invalidations that a `/studio` refresh performed
     before cards existed. A card failure then reports the page (and, for
     `/studio`, navigation and chat) as refreshed and the card as not
     confirmed, and the audit entry keeps the header and chat results. Use
     `res.revalidate`, not
     `revalidatePath`. In the local spike `res.revalidate` regenerated the
     card inside the admin request. When regeneration threw, the old card
     stayed in the cache and the call rejected, so the failure was reported.
     `revalidatePath` only dropped the entry, so while the card could not be
     generated the next public request got a 500.
   - (b) each production deployment starts with an empty ISR cache.

   Accepted trade-off: a Notion edit to a title, cover, Social Image, Author
   or publish date that is not followed by a manual refresh keeps the old card
   until the next deployment. The page itself still follows its six-hour ISR
   window, so for a while the page and its card can disagree.
4. **One URL spelling.** `getSocialImageUrl(pageId)` returns
   `${host}/social-card/<id>`, where `<id>` is the dashed lowercase UUID
   (`parsePageId(pageId, { uuid: true })`). Production emits both spellings
   today. `/studio` passes the compact `rootNotionPageId`. Slug pages and the
   feed pass sitemap ids, which `getAllPagesInSpace` stores dashed, and
   `resolveNotionPage` dashes the ids it parses. The dashed form is chosen
   because a redirect can rebuild it from a compact id but cannot remove the
   dashes (item 5). Replace `api.getSocialImage` in `lib/config.ts` with the
   new path. `og:image`, `twitter:image`, the JSON-LD `image` and the feed
   enclosure all go through this helper, so they move together. The handler
   accepts only that exact spelling
   (`/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/`), so
   that one card has one ISR entry and one path to invalidate. While changing
   the feed, correct the enclosure `type`: it says `image/jpeg`, but `next/og`
   returns PNG.
5. **Old URLs.** Add `redirects()` to `next.config.js` (it has none today).
   Vercel applies these at the routing layer, without a function. Each `has`
   value is anchored (`^…$`):
   - A dashed `id` goes to `/social-card/:id`.
   - A compact `id` is captured as five fixed-width groups and goes to
     `/social-card/:a-:b-:c-:d-:e`. This passed the local spike. The reverse
     (`/social-card/:a:b:c:d:e`) is rejected at build time ("Must have text
     between two parameters").
   - Both rules live in a small `.mjs` module that `next.config.js` imports,
     so tests can read them.
   - Both use `permanent: false` (307), so crawlers do not pin the
     redirect and a rollback takes effect.

   A request without an `id`, or with any other `id` value (uppercase, extra
   characters, junk), matches no rule and gets the static 404 page. There is
   no redirect for the no-`id` form. Pages never emit it, because
   `getSocialImageUrl` returns `null` without an id. A hard-coded root id
   could also be silently contradicted by a production site-config override. The old route's lowercase-only parser never
   accepted uppercase ids either. Next appends the source query to the
   destination: the target is `/social-card/<id>?id=<…>`. A
   `next.config.js` redirect cannot drop it, because Next merges the source
   query into any destination query. Locally the ISR entry ignores the
   query: a request with it was a HIT on the entry seeded without it. The
   CDN will key it separately, which costs nothing as long as the ISR entry
   serves it. That remains to be confirmed on production.
   `pages/api/social-image.tsx` is then unreachable and is deleted in the same
   change. It was the only Edge route. Update the comment in
   `instrumentation.ts` that names it: the edge-runtime guard stays, because
   middleware still runs on the edge. Also update the line reference in
   `docs/ui/color-audit.md`.
6. **Never store a failure for a card that could be valid.** A well-formed
   id whose page is in another workspace, has no root block, or hits a Notion
   or render failure must not leave a cached error or a blank card. There is
   one deliberate exception. An id that does not match the canonical pattern
   can never become valid, so the handler answers it with `notFound()` before
   any Notion call and lets the 404 be stored. A repeat scanner hit on the
   same id then costs no function run and writes no error log. The cost is
   one ISR write per distinct malformed id. The current route has two error-path
   defects to avoid. It calls `res.status(...)`, but an Edge API route
   receives no response object, so the other-workspace path throws instead of
   returning 400. Its `parsePageId` call is an unanchored search, so any
   string that contains 32 hex characters passes.

   Mechanism (local spike, Next 15.5.28): **every failure for a well-formed
   id throws, and a malformed id calls `notFound()`.** A
   returned 400 or 500 `Response`, a `Response` carrying
   `cache-control: private, no-store`, and `notFound()` were all stored and
   served as HITs on the next request. Calling `unstable_noStore()` or
   `connection()` before returning did not prevent storage. A thrown error was
   not stored: the response was a 500 with
   `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`,
   and the next request ran the handler again. The cost: the body is the
   Pages Router 500 page, rendered once per failing request, and Next prints
   the error to the function log.
7. **Logging and telemetry.** The current route logs nothing, and the new
   handler adds no ad-hoc logs. Any diagnostic that turns out to be needed
   uses the existing domain logger and follows the telemetry docs. Note that
   on Node every cold start runs `instrumentation.ts` `register()`, which
   loads the Langfuse OTel processor when credentials are set. The handler
   creates no spans.

## Expected effect

**Estimate**: about 85 s/day falls to about 30 s/day. With the recent
deployment frequency of 12 deploy days in 30, each deployment regenerates each
requested card once, and every later request in that deployment is an ISR hit.
Each manual refresh adds one regeneration for that card.

These observations would falsify the estimate:

- the new route's invocations per day stay near the old route's 78;
- the same card shows more than one generation within a deployment without a
  refresh;
- the Node cold start or render cost is enough higher than Edge that the
  remaining regenerations cost more than the estimate assumes;
- ISR read or write usage grows enough to matter on the plan.

## Risks and side effects

- **Stale card after an edit without a refresh**, which can last until the
  next deployment. Accepted (design item 3).
- **Node cold start may cost more than Edge.** The Node handler also runs
  `instrumentation.ts`, and Node bundles are larger. This matters only for
  regenerations, which are now rare.
- **ISR usage.** Each regeneration is an ISR write (one PNG, tens of KB) and
  each hit is an ISR read. Both count toward plan allowances. Watch them for
  the first week.
- **Deploy-day burst.** After each deployment the first request for each card
  is a miss. If the crawler happens to sweep many cards on that day, the
  saving is lower for that day.
- **Failures render the 500 page.** A well-formed id that fails throws, so
  each such request renders the Pages Router 500 page and writes an error to
  the function log. A well-formed unknown id is therefore not cached.
  Malformed ids get a stored 404 instead (design item 6).
- **Malformed-id writes.** Each distinct malformed id stores one small 404
  entry for the rest of the deployment.
- **Failed refresh retries.** After a refresh whose regeneration fails, the
  old card is served under a 3-second window. While the failure lasts, a
  request after that window can start another background regeneration (local
  observation).
- **Hanging cover image.** A cover URL that passes the HEAD check but never
  answers the GET holds the render, and every request for that card, until
  the function times out (spike result 6). Nothing is stored. Bound the
  renderer's image fetch only if production shows this happening.
- **Client caches.** The card keeps the one-year `max-age`, as today, so a
  crawler or browser that honors it keeps an old card after a refresh.
- **Redirect hop.** Crawlers following an old URL take one 307 hop. Platforms
  that refuse to follow redirects for images would show no card for links
  shared before the change. Re-sharing or a platform cache refresh fixes it.
  If production shows this, switch to the rewrite fallback (approach D).

## Rollback

Revert the commit and deploy. The 307 redirects are not cached as permanent,
so crawlers return to `/api/social-image` once it exists again. New page HTML
emits the old URL after its next ISR regeneration or the deployment.
`/social-card/<id>` URLs that crawlers saw in the meantime would 404 until
those crawlers refresh the page metadata. If that matters, keep a reverse
redirect from `/social-card/:id` to `/api/social-image?id=:id` in the revert.

## Spike results and remaining production checks

The spikes ran on 2026-12-18 against `next build` + `next start` (Next
15.5.28), using a throwaway handler with the same route config. One run was in
a minimal app. The other was in this project, built through the CI Notion
fixture script, with a stubbed card that made no Notion calls. Local
`next start` uses Next's own incremental cache, not Vercel's ISR, so every
result below is local-only until it is repeated on production.

1. **Admin invalidation.** `res.revalidate("/social-card/<id>")` from a Pages
   API route regenerated the card during that call. The next request was a
   HIT with the new body (render counter +1 inside the revalidate call). When
   regeneration threw, the call rejected with
   `Failed to revalidate … Invalid response 500`. The old card kept being
   served with `cache-control: s-maxage=3`; once rendering worked again, the
   first request after that short window regenerated it and the entry
   returned to `s-maxage=31536000`. `revalidatePath` from an App Router
   handler also worked, but it only dropped the entry: the next request
   rendered, and while rendering threw, that request got a 500. Decision:
   use `res.revalidate` in the existing admin route; no new handler. Still to
   confirm on production: one refresh followed by one request with no new
   invocation, and a changed card.
2. **Failure storage.** See design item 6. Only a thrown error is not stored,
   which is also what makes the stored 404 for malformed ids possible.
   Still to confirm on production: a thrown request leaves no ISR entry and
   the next request invokes the function again.
3. **Build output.** The project build lists `○ /social-card/[id]`
   (Static). `prerender-manifest.json` has it under `dynamicRoutes` with
   `fallback: null` (blocking, on demand) and no entries under `routes`, and
   the build made no extra Notion requests (the fixture script exits non-zero
   on any request it does not support). Still to confirm on production: a
   cached request runs no function.
4. **Interception.** The build reported no route conflict with
   `pages/[pageId].tsx`. Requests reached the handler, and `/social-card`
   with no id returned the static 404. `middleware.ts` does not match the
   path.
5. **Spellings and query.** See design items 4 and 5. Still to confirm on
   production: `/social-card/<id>?id=<id>` is served from the same ISR entry
   with no invocation. It is also worth checking whether Vercel's redirect
   keeps the query.
6. **Render-time failures.** `ImageResponse` renders lazily, so this run
   covered failures that happen after the handler returns. The project
   fixture build
   with a site-config override pointed the page cover at a local image
   server whose HEAD always returns 200. Under `next start`:
   - When the cover GET returned 500, non-image bytes labelled `image/png`,
     or HTML, the renderer failed with
     `Image size cannot be determined`. The response was a 500
     `private, no-store`, nothing was stored, and the next request rendered
     normally (MISS, then a full card).
   - Next consumes the whole response body before storing it, so a lazy
     render failure surfaces as a thrown error. No empty or truncated 200
     was cached, and the handler needs no extra buffering.
   - A truncated PNG with a valid header rendered a complete 1200x630 card
     (title, author, logos) with the cover area left blank, and it was
     stored. That card is a valid PNG that cannot be told apart from a
     good one without decoding the cover again. The old Edge route
     rendered it the same way. It stays until a refresh or the next
     deployment.
   - A cover GET that never answers left the request pending. A second
     request for the same card waited on the same render instead of starting
     a new one. Locally neither had finished after 15 s. On Vercel the
     function duration limit ends it with an error, which is not stored.
     The old route had the same unbounded renderer fetch.
7. **Rendering on Node.** `ImageResponse` rendered a 1200x630 PNG on the
   Node runtime with `lib/fonts/inter-semibold.ts`: 84 ms for the first
   render in a fresh server, 23 ms for the next, for a stub card with no
   cover. The response keeps the `next/og` header
   `public, immutable, no-transform, max-age=31536000` on HITs. Production
   CPU per generation and cold start remain unknown; measure after deploy.

## Verification

Unit tests (`node:test`, under `test/`):

- `getSocialImageUrl` returns `/social-card/<dashed id>` for compact, dashed
  and uppercase input, and `null` for no id.
- The redirect rules map a dashed `id` and a compact `id` to the expected 307
  destinations, and match nothing for an absent `id` or junk.
- Carry over `test/social-image-budget.test.ts`. It is not a bundle-size
  test: it bundles the route with esbuild, stubs `ky`, `next/og`,
  `@/lib/notion-api` and the font, and asserts the Notion read count, the
  read options, the cover HEAD count, cover priority and fallback, and the
  1200x630 render. Point it at the shared card module and at the new handler,
  which is invoked with a `Request` and `{ params }`.
- Error cases: a malformed id returns a 404 and makes no Notion read. A
  well-formed id whose page is in another workspace, has a missing block, or
  hits a Notion failure throws rather than returning a `Response`, so nothing
  is stored (design item 6).
- The admin refresh revalidates both the page path and the card path, and
  reports a card failure as its own stage.

Production checks after deploy:

- A card requested once is served from the ISR cache with no invocation when
  requested again after more than 2 hours and after more than 20 hours.
- An admin refresh of that page makes the next card request regenerate.
- `/api/social-image?id=<compact id>` and `?id=<dashed id>` return a 307 to
  the dashed `/social-card/` path with no function invocation.
- An old-format URL, compact and dashed, requested twice hours apart ends in
  a cache hit with no function invocation.
- After an admin refresh, the card reached through an old-format URL is the
  regenerated one.

Metric to watch for 7 days: invocations and cold starts per day on
`/api/social-image` (expected zero) and `/social-card/[id]` (expected about
one per requested card per deploy day, plus refreshes), along with function
CPU and ISR reads and writes.
