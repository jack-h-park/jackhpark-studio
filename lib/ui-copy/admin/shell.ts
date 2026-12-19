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
  /** The display settings popover: theme, then language (guidelines § 12). */
  display: {
    displaySettings: "Display settings",
    buttonLabel: (theme: string) => `Display settings (theme: ${theme})`,
    themeGroup: "Theme",
    themes: {
      system: "System",
      light: "Light",
      dark: "Dark",
    },
    languageGroup: "Language",
  },
});
