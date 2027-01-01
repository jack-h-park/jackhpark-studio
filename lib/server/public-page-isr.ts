/**
 * Passive ISR window for a successfully rendered `/studio`. It only bounds how
 * long an edit made in Notion stays invisible when nobody runs the Admin
 * manual refresh; that refresh revalidates on demand and is the immediate
 * path. Availability probes keep a few pages permanently warm, so a shorter
 * window makes every continuously probed page regenerate that much more often.
 */
export const PUBLIC_PAGE_ISR_REVALIDATE_SECONDS = 21_600;

/**
 * Passive ISR window for a successfully rendered Notion page under
 * `/[pageId]`: seven days. Most of these pages are requested only once or
 * twice a day, so any window shorter than the gap between views makes almost
 * every view find the page stale and pay a background regeneration. Admin
 * save and the Admin manual refresh revalidate on demand and are unaffected.
 * The cost: an edit made directly in Notion, including a new entry under a
 * listing or gallery page, can take up to this window to appear unless the
 * affected page is refreshed manually.
 */
export const NOTION_PAGE_ISR_REVALIDATE_SECONDS = 604_800;

/**
 * Window of the cached 404 for a `/[pageId]` slug that resolved to no page.
 * Deliberately not tied to the success window: a page wrongly reported as
 * unknown must recover within the hour without anyone refreshing it. (A slug
 * published after the build is not such a case: production resolves slugs
 * against the sitemap bundled at build time, so it stays unknown until the
 * next deployment, which starts with an empty ISR cache.)
 */
export const UNKNOWN_NOTION_ROUTE_REVALIDATE_SECONDS = 3600;
