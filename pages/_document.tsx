import { IconContext } from "@react-icons/all-files";
import Document, {
  type DocumentContext,
  type DocumentInitialProps,
  Head,
  Html,
  Main,
  NextScript,
} from "next/document";

import { GoogleAnalyticsBootstrap } from "@/components/analytics/GoogleAnalyticsBootstrap";
import { name } from "@/lib/config";
import { THEME_NOFLASH_SCRIPT } from "@/lib/theme";
import {
  type AdminLocale,
  adminLocaleFromCookieHeader,
  DEFAULT_ADMIN_LOCALE,
  isAdminPath,
} from "@/lib/ui-copy/admin/locale";

type DocumentProps = DocumentInitialProps & {
  lang: AdminLocale;
  onAdmin: boolean;
};

export default class MyDocument extends Document<DocumentProps> {
  /**
   * `<html lang>` follows the Admin language on `/admin/*` only; every other
   * route is English (shared guidelines § 4, D1). Public pages are statically
   * generated, so they reach this at build time with no request and stay
   * English. Client-side navigation keeps the attribute in step through
   * `AdminDocumentLang` in `_app`.
   */
  static override async getInitialProps(
    ctx: DocumentContext,
  ): Promise<DocumentProps> {
    const initialProps = await Document.getInitialProps(ctx);
    const onAdmin = isAdminPath(ctx.pathname);
    const lang = onAdmin
      ? adminLocaleFromCookieHeader(ctx.req?.headers.cookie)
      : DEFAULT_ADMIN_LOCALE;
    return { ...initialProps, lang, onAdmin };
  }

  override render() {
    return (
      <IconContext.Provider value={{ style: { verticalAlign: "middle" } }}>
        <Html lang={this.props.lang}>
          <Head>
            <meta name="application-name" content={name} />
            <meta name="apple-mobile-web-app-title" content={name} />
            <meta name="msapplication-TileColor" content="#000000" />
            <meta name="theme-color" content="#000000" />
            <link rel="shortcut icon" href="/favicon.ico" />
            <link
              rel="icon"
              type="image/png"
              sizes="32x32"
              href="/favicon-32x32.png"
            />
            <link
              rel="icon"
              type="image/png"
              sizes="16x16"
              href="/favicon-16x16.png"
            />
            <link
              rel="apple-touch-icon"
              sizes="180x180"
              href="/apple-touch-icon.png"
            />

            <link rel="manifest" href="/manifest.json" />

            {!this.props.onAdmin && <GoogleAnalyticsBootstrap />}
          </Head>

          <body>
            {/* react-notion-x가 찾는 포탈 루트 (항상 존재하도록 서버에서 미리 추가) */}
            <div className="notion-frame" style={{ display: "none" }} />

            <script
              dangerouslySetInnerHTML={{ __html: THEME_NOFLASH_SCRIPT }}
            />
            <Main />

            <NextScript />
          </body>
        </Html>
      </IconContext.Provider>
    );
  }
}
