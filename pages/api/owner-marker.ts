import type { NextApiRequest, NextApiResponse } from "next";

import {
  OWNER_MARKER_PATH,
  ownerMarkerCookie,
} from "@/lib/analytics/owner-marker";

function page(title: string, message: string, href: string, action: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root { color-scheme: light dark; }
body { margin: 0; padding: 48px 24px; font: 16px/1.6 system-ui, sans-serif; }
main { max-width: 32rem; margin-inline: auto; }
h1 { font-size: 22px; }
a { display: inline-block; margin-right: 24px; padding-block: 8px; }
</style>
</head>
<body>
<main>
<h1>${title}</h1>
<p>${message}</p>
<p><a href="/">Go to the site</a><a href="${href}">${action}</a></p>
</main>
</body>
</html>
`;
}

/**
 * Marks or unmarks this browser as the owner's. It needs no sign-in: whoever
 * opens it only takes their own visits out of the totals.
 */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).end();
    return;
  }

  const mark = req.query.action !== "remove";
  res.setHeader(
    "Set-Cookie",
    ownerMarkerCookie(mark, process.env.NODE_ENV === "production"),
  );
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res
    .status(200)
    .send(
      mark
        ? page(
            "This browser is marked as yours",
            "Its visits are left out of the visitor totals.",
            `${OWNER_MARKER_PATH}?action=remove`,
            "Remove the mark",
          )
        : page(
            "The mark is removed",
            "New visits from this browser are counted again.",
            OWNER_MARKER_PATH,
            "Mark it again",
          ),
    );
}
