// global styles shared across the entire site
import "../styles/global.css";
import "@/styles/ai-design-system.css";

// this might be better for dark mode
// import 'prismjs/themes/prism-okaidia.css'
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import React, { useEffect } from "react";

import { useSiteAnalytics } from "@/components/analytics/SiteAnalytics";
import { ChatPromotionSessionProvider } from "@/components/chat/context/ChatPromotionSessionContext";
import { DarkModeProvider } from "@/components/DarkModeProvider";
import { NavigationProgress } from "@/components/NavigationProgress";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminGatewayProvider } from "@/lib/admin/gateway-context";
import { notionPolishProfile } from "@/lib/config";
import { geistMono, geistSans } from "@/lib/fonts";
import { AdminLocaleProvider } from "@/lib/ui-copy/admin/context";
import { isAdminPath, parseAdminLocale } from "@/lib/ui-copy/admin/locale";

export {
  event,
  GA_TRACKING_ID,
  pageview,
} from "@/components/analytics/SiteAnalytics";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  // Apply the notion-polish-* body class once for the entire session.
  // This must live here (not inside NotionPage) so it is never removed
  // during client-side page transitions — removing it mid-navigation is
  // what caused the full-screen white flash on back navigation.
  useEffect(() => {
    document.body.classList.add(`notion-polish-${notionPolishProfile}`);
  }, []);

  // Admin pages return `adminLocale` from getServerSideProps; public pages
  // return none and are never rendered in it (shared guidelines § 4, D1).
  const onAdmin = isAdminPath(router.pathname);
  const adminLocale = onAdmin
    ? parseAdminLocale((pageProps as { adminLocale?: unknown }).adminLocale)
    : "en";

  const adminViaGateway =
    onAdmin &&
    (pageProps as { adminViaGateway?: unknown }).adminViaGateway === true;

  // Admin is an operating tool: its paths and hostname stay out of the public
  // site's analytics.
  useSiteAnalytics(router.events, true, !onAdmin);

  // `_document` sets <html lang> on the first response only; keep it in step
  // across client-side navigation into, out of and within Admin.
  useEffect(() => {
    document.documentElement.lang = adminLocale;
  }, [adminLocale]);

  return (
    <DarkModeProvider>
      {/* Geist on every Pages Router surface: Notion pages, the chat, the
          landing page and Admin. Declared on :root rather than as a wrapper
          class so portalled UI (drawers, the floating chat) resolves it too. */}
      <style jsx global>{`
        :root {
          --font-geist-sans: ${geistSans.style.fontFamily};
          --font-geist-mono: ${geistMono.style.fontFamily};
        }
      `}</style>
      <ChatPromotionSessionProvider>
        <TooltipProvider>
          <NavigationProgress />
          <AdminLocaleProvider locale={adminLocale}>
            <AdminGatewayProvider viaGateway={adminViaGateway}>
              <Component {...pageProps} />
            </AdminGatewayProvider>
          </AdminLocaleProvider>
        </TooltipProvider>
      </ChatPromotionSessionProvider>
    </DarkModeProvider>
  );
}
