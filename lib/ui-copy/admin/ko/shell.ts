import type { Messages } from "../define";
import type { shellCopy } from "../shell";

/** The Admin Console shell, its section row and the tab title's app name. */
export const shellCopyKo: Messages<typeof shellCopy> = {
  // "Admin" is the surface's name, so it stays in Latin script.
  appName: "Admin",
  homeAriaLabel: "Jack H. Park Studio 홈",
  breadcrumbAriaLabel: "이동 경로",
  sectionsAriaLabel: "Admin 섹션",
  signOut: "로그아웃",
  markOwnBrowser: "이 브라우저를 내 것으로 표시",
  studioBar: {
    appName: "jackhpark.com Admin",
    externalTools: "외부 도구",
    listFailed: "앱 목록을 불러오지 못했습니다.",
    openLauncher: "Launcher 열기",
  },
  loadingPage: "페이지 불러오는 중…",
  sections: {
    ingestion: "수집",
    documents: "문서",
    interviewBank: "인터뷰 뱅크",
    chatConfig: "채팅 구성",
  },
  /** The display settings popover: theme, then language (guidelines § 12). */
  display: {
    displaySettings: "표시 설정",
    buttonLabel: (theme: string) => `표시 설정 (테마: ${theme})`,
    themeGroup: "테마",
    themes: {
      system: "시스템",
      light: "라이트",
      dark: "다크",
    },
    languageGroup: "언어",
  },
};
