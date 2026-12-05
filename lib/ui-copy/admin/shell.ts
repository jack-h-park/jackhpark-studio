import { defineCopy } from "./define";

/** The Admin Console shell, its section row and the tab title's app name. */
export const shellCopy = defineCopy({
  appName: "Admin",
  homeAriaLabel: "Jack H. Park Studio home",
  breadcrumbAriaLabel: "Breadcrumb",
  sectionsAriaLabel: "Admin sections",
  signOut: "Sign out",
  loadingPage: "Loading page",
  sections: {
    ingestion: "Ingestion",
    documents: "Documents",
    interviewBank: "Interview bank",
    chatConfig: "Chat config",
  },
});
