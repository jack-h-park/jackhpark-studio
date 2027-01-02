/**
 * The mark a browser carries when it belongs to the site's owner, so the weekly
 * visit totals can set its visits aside. Admin cannot mark the browser itself:
 * it is usually open on another site. The server sets the cookie because a
 * cookie written by script can be dropped after a short absence.
 */
import type { PostHog } from "posthog-js";

export const OWNER_MARKER_PATH = "/api/owner-marker";
export const OWNER_PROPERTY = "site_owner";

const COOKIE = "jhp_owner";
/** 400 days, the longest a browser keeps a cookie. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

export function ownerMarkerCookie(mark: boolean, secure: boolean): string {
  const value = mark ? "1" : "";
  const maxAge = mark ? MAX_AGE_SECONDS : 0;
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure ? "; Secure" : ""}`;
}

export function hasOwnerMarker(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((part) => part.trim() === `${COOKIE}=1`);
}

/**
 * The weekly totals sort by person, and one who ever sent the property stays the
 * owner. A browser whose mark was removed therefore starts as a new visitor.
 */
export function syncOwnerProperty(
  client: Pick<PostHog, "get_property" | "register" | "reset">,
  cookieHeader: string,
): void {
  if (hasOwnerMarker(cookieHeader)) {
    client.register({ [OWNER_PROPERTY]: true });
  } else if (client.get_property(OWNER_PROPERTY)) {
    client.reset();
  }
}
