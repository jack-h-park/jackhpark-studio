// Old `/api/social-image?id=<page id>` URLs stay in crawler caches and keep
// being revisited, so they redirect to the ISR-cached card route instead of
// running a function. Temporary (307) so a rollback is not pinned in crawler
// caches. A request with no id or a malformed one matches nothing and gets the
// static 404 page.
//
// The card route serves only the dashed spelling. A compact id is captured as
// five fixed-width groups and re-joined with dashes, because a redirect
// destination cannot join adjacent parameters without text between them, so
// the reverse mapping is impossible.

/**
 * @typedef {{ type: "query"; key: string; value: string }} QueryCondition
 * @typedef {{ source: string; has: QueryCondition[]; destination: string; permanent: false }} SocialImageRedirect
 */

/** @returns {SocialImageRedirect[]} */
export function socialImageRedirects() {
  return [
    {
      source: "/api/social-image",
      has: [
        {
          type: "query",
          key: "id",
          value:
            "^(?<id>[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$",
        },
      ],
      destination: "/social-card/:id",
      permanent: false,
    },
    {
      source: "/api/social-image",
      has: [
        {
          type: "query",
          key: "id",
          value:
            "^(?<a>[0-9a-f]{8})(?<b>[0-9a-f]{4})(?<c>[0-9a-f]{4})(?<d>[0-9a-f]{4})(?<e>[0-9a-f]{12})$",
        },
      ],
      destination: "/social-card/:a-:b-:c-:d-:e",
      permanent: false,
    },
  ];
}
