export type PublicPageRevalidationTarget = { path: string; pageId: string };

export function resolvePublicPageRevalidationTarget(
  input: unknown,
  canonicalPageMap: Record<string, string>,
  rootPageId: string,
): PublicPageRevalidationTarget | null {
  if (input === "/studio") return { path: "/studio", pageId: rootPageId };
  if (
    typeof input !== "string" ||
    !/^\/[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(input)
  ) {
    return null;
  }

  const slug = input.slice(1).toLowerCase();
  if (slug === "admin" || slug === "api") return null;
  if (!Object.hasOwn(canonicalPageMap, slug)) return null;

  const pageId = canonicalPageMap[slug];
  return typeof pageId === "string" && pageId.trim().length > 0
    ? { path: `/${slug}`, pageId }
    : null;
}
