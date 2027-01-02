import { defineCopy } from "./define";

/** The Admin Console shell, its section row and the tab title's app name. */
export const shellCopy = defineCopy({
  appName: "Admin",
  homeAriaLabel: "Jack H. Park Studio home",
  breadcrumbAriaLabel: "Breadcrumb",
  sectionsAriaLabel: "Admin sections",
  signOut: "Sign out",
  /** Leaves this browser's public-site visits out of the visitor totals. */
  markOwnBrowser: "Mark this browser as mine",
  studioBar: {
    // The name the private apps' directory gives this app, used until it loads.
    appName: "jackhpark.com Admin",
    externalTools: "External tools",
    listFailed: "The app list could not be loaded.",
    openLauncher: "Open the Launcher",
  },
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
