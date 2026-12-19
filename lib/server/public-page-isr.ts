/**
 * Passive ISR window for a successfully rendered public Notion page
 * (`/[pageId]` and `/studio`). It only bounds how long an edit made in Notion
 * stays invisible when nobody runs the Admin manual refresh; that refresh
 * revalidates on demand and is the immediate path. Availability probes keep a
 * few pages permanently warm, so a shorter window makes every continuously
 * probed page regenerate that much more often.
 */
export const PUBLIC_PAGE_ISR_REVALIDATE_SECONDS = 21_600;
