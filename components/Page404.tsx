import { ErrorPage } from "./ErrorPage";

// One calm not-found page for unknown routes and unresolvable Notion pages.
// Visitors never see the upstream error message or the Notion page ID.
export function Page404() {
  return <ErrorPage statusCode={404} />;
}
