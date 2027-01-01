# Social Card Cache Operations

## Scope and Current Evidence

Every public page's `og:image`, `twitter:image`, BlogPosting JSON-LD `image`
and RSS enclosure point at `/social-card/<page id>`, an App Router route
handler (`app/social-card/[id]/route.ts`) whose rendered PNG is stored in the
ISR cache. The design and its evidence are in
[the social card ISR design](../superpowers/specs/2026-12-18-social-card-isr-design.md).

All behaviour below was observed locally with `next build` (through
`scripts/ci/build-with-notion-fixture.mjs`) and `next start`, with Notion
replaced by a local stub. Local `next start` uses Next's own incremental
cache, not Vercel's ISR or CDN. Nothing here establishes production cache
hits, invocation counts or CPU savings. Those are the open production checks
at the end of this document.

## Response Boundary

| Request | Response | Stored |
| --- | --- | --- |
| `/social-card/<dashed lowercase uuid>`, page renders | 200 `image/png` 1200x630, `cache-control: public, immutable, no-transform, max-age=31536000` | Yes, until an admin refresh or the next deployment; no time-based revalidation |
| `/social-card/<anything else>` (compact, uppercase, junk) | 404, before any Notion read | Yes, on purpose: such an id can never become a card |
| `/social-card/<dashed uuid>` that fails (unknown page, other workspace, missing block, Notion or render error) | 500 `private, no-cache, no-store, max-age=0, must-revalidate` (thrown) | No; the next request runs the handler again |
| `/api/social-image?id=<compact or dashed id>` | 307 to `/social-card/<dashed id>?id=<original>` | Routing-layer redirect, no function |
| `/api/social-image` without a usable `id` | Static 404 | No route matches |

Rendering is lazy, but Next reads the whole body before storing it. In the
local smoke run, a cover that failed during rendering (a 500, non-image
bytes, or HTML behind a passing HEAD check) produced the same thrown 500 and
nothing was stored. A truncated cover with a valid header renders a full
card with a blank cover area, and that card is stored. A cover that never
answers holds the render, and later requests for that card, until the
function times out; nothing is stored.

Next stores whatever a static route handler returns, including a 404 or 500
`Response` and even one that declares `no-store`. Only a thrown error escapes
the cache. That is why every failure for a well-formed id throws: a card that
could be valid must never be hidden behind a cached error. A failing
well-formed id costs one invocation per request, renders the Pages Router 500
page and writes an error to the function log.

The redirect carries the source query to the destination, and
`next.config.js` redirects cannot drop it. Locally the ISR entry ignores the
query, so `/social-card/<id>?id=…` is served from the same entry as
`/social-card/<id>`.

## Manual Refresh

Cards do not follow the page ISR windows. An edit to a page's title,
cover, Social Image, Author or publish date reaches its card only through the
Admin public page refresh or the next production deployment.

Pages themselves regenerate passively every seven days under `/[pageId]` and
every six hours on `/studio` (`lib/server/public-page-isr.ts`). Admin save and
the manual refresh are on-demand and take effect at once. A page edited
directly in Notion therefore needs a manual refresh to appear sooner than
seven days, and a listing or gallery page needs a manual refresh after a new
entry is published under it. A slug that resolved to no page is cached as a
404 for one hour only.

A refresh of one page path revalidates the page, then, for `/studio`, the
shared navigation header and the public chat shell, and last the page's card
(`/studio` refreshes the root page's card). The card goes last so a card
failure never skips the navigation and chat invalidations. The card is regenerated inside the
refresh request. In the local smoke run, the next card request was a HIT
with the new image, and the old-format URL then led to the new image too.

If the card cannot be regenerated, the previous card stays in the cache and
keeps being served. The refresh then answers 500 with:

> The page refresh completed, but its social card refresh was not confirmed. Check the refresh diagnostics before trying again.

On `/studio` the message instead says the page and shared navigation refresh
completed and the public chat cache refresh was requested, and that the
social card refresh was not confirmed. The audit entry records
`stage: "card_revalidation"` with `pageRevalidated: true`. On `/studio` it
also records the header verification and the chat invalidation result
already obtained. Check the cause (usually a Notion read or the cover image)
before refreshing again. Do not repeat the action just to check whether the
card changed. A header or chat failure on `/studio` stops before the card
stage, so the card was not refreshed in that case.

## Accepted Trade-offs

- A Notion edit without a manual refresh keeps the old card until the next
  deployment, while the page itself updates within seven days (six hours on
  `/studio`).
- The one-year `max-age` is unchanged from the previous route, so a browser or
  crawler that honours it can keep an old card after a refresh.
- Each distinct malformed id stores one small 404 for the rest of the
  deployment.

## Production Checks Still Open

These need a deployment and cannot be shown locally:

- A card requested again after more than 2 hours and after more than 20 hours
  is served from the ISR cache with no function invocation.
- An old-format URL, compact and dashed, requested twice hours apart ends in a
  cache hit with no invocation. If the carried `?id=` query creates a
  separate cache entry that a refresh does not clear, or crawlers do not follow
  the 307, switch to the rewrite fallback recorded in the design.
- After an admin refresh, the card reached through the new URL and through an
  old-format URL is the regenerated one.
- A failing well-formed id leaves no ISR entry on Vercel.
- For 7 days, watch invocations, cold starts and CPU per day on
  `/social-card/[id]`, and ISR reads and writes.
