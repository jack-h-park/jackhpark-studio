#!/usr/bin/env node

const baseUrl = (
  process.env.PROD_BASE_URL ?? "https://www.jackhpark.com"
).replace(/\/$/, "");
const scope = process.env.SMOKE_SCOPE ?? "core";
const timeoutMs = Number(process.env.SMOKE_TIMEOUT_MS ?? 20000);
const failures = [];

async function check(path, expectedStatuses, predicate) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${baseUrl}${path}`, {
      redirect: "manual",
      signal: controller.signal,
      headers: { "User-Agent": "jackhpark-prod-smoke/1.0" },
    });
    const body = await response.text();
    const latencyMs = Date.now() - startedAt;
    const contentType = response.headers.get("content-type") ?? "";
    const statusOk = expectedStatuses.includes(response.status);
    const predicateOk = predicate
      ? predicate({ body, contentType, response })
      : true;
    const result = statusOk && predicateOk ? "PASS" : "FAIL";
    console.log(`${result} ${path} ${response.status} ${latencyMs}ms`);
    if (!statusOk || !predicateOk) {
      failures.push({
        path,
        status: response.status,
        latencyMs,
        contentType,
        body: body.slice(0, 160),
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.log(`FAIL ${path} ${message}`);
    failures.push({
      path,
      status: null,
      latencyMs: Date.now() - startedAt,
      error: message,
    });
  } finally {
    clearTimeout(timer);
  }
}

const html =
  (title) =>
  ({ body }) =>
    body.includes(`<title`) && body.includes(title);
const chatRuntime = ({ body, contentType }) => {
  if (!contentType.includes("application/json")) return false;
  try {
    const payload = JSON.parse(body);
    return (
      typeof payload?.runtime?.engine === "string" &&
      payload.runtime.engine.length > 0
    );
  } catch {
    return false;
  }
};

await check("/", [200], html("Ask JackGPT"));
await check("/chat", [200], ({ body }) => {
  // Consume comments and raw text in place so they cannot supply a title.
  const tokens =
    /<!--[\s\S]*?(?:-->|$)|<(script|style|template|noscript)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)|<title(?:\s[^>]*)?>([^<]*)<\/title\s*>|<\/head\s*>|<body\b|<[a-z][^>"']*(?:(?:"[^"]*"|'[^']*')[^>"']*)*>/gi;
  for (const [tag, , title] of body.matchAll(tokens)) {
    if (title !== undefined) return title.includes("Ask JackGPT");
    if (/^<\/head|^<body\b/i.test(tag)) break;
  }
  return false;
});
await check("/studio", [200]);
await check("/feed", [200]);
await check("/admin/sign-in", [200]);
await check("/api/chat-runtime", [200], chatRuntime);
await check("/assets/avatar-favicon/error.png", [200], ({ contentType }) =>
  contentType.includes("image/png"),
);

// Notion content canaries, one per depth. Every check above sits on a top-level
// route, and on 2026-09-03 all of them stayed green while 48 leaf pages served
// 404 for days: a rate-limited build had cached `notFound` for pages nothing was
// watching. These three were each actually dead in that incident.
//
// Checkly monitors the same three, and is the one to trust on timing: this
// workflow's cron says `*/5` but GitHub fires scheduled workflows on a
// best-effort basis for public repos — measured median interval across 28 runs
// was 212 minutes. These stay here as independent coverage so the canaries
// do not disappear again if Checkly is ever trimmed a second
// time. Full coverage is the post-deploy sitemap sweep, not more checks here:
// these pages are generated on demand, and polling all 162 would rebuild the
// rate-limit storm that caused the incident.
await check("/experience-background", [200]);
await check("/aws", [200]);
await check("/beluga", [200]);

if (scope === "full") {
  await check("/landing", [200, 301, 302, 307, 308]);
  await check("/robots.txt", [200]);
  await check(
    "/sitemap.xml",
    [200],
    ({ contentType }) =>
      contentType.includes("xml") || contentType.includes("text"),
  );
  await check("/404", [404]);
}

if (failures.length > 0) {
  console.error(JSON.stringify({ baseUrl, scope, failures }, null, 2));
  process.exitCode = 1;
}
