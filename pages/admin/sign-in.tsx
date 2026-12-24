import type { GetServerSideProps } from "next";
import Head from "next/head";
import { useRouter } from "next/router";
import { signIn } from "next-auth/react";

import {
  type AdminLocaleProps,
  readAdminLocale,
} from "@/lib/admin/request-locale";
import { adminTabTitle } from "@/lib/tab-title";
import { useAdminCopy } from "@/lib/ui-copy/admin/context";

export default function AdminSignInPage() {
  const adminCopy = useAdminCopy();
  const copy = adminCopy.signIn;
  const PAGE_TAB_TITLE = adminTabTitle(copy.page);
  // NextAuth sends a refused sign-in back here with `?error=AccessDenied`.
  const { query } = useRouter();
  const refused = query.error === "AccessDenied";

  return (
    <>
      <Head>
        <title>{PAGE_TAB_TITLE}</title>
        <link rel="dns-prefetch" href="https://accounts.google.com" />
        <link rel="preconnect" href="https://accounts.google.com" />
      </Head>
      <main
        data-theme="jp"
        className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12"
      >
        <section className="w-full max-w-md rounded-[var(--radius-lg)] border border-[color:var(--border-default)] bg-[var(--bg-card)] p-8">
          <p className="m-0 flex items-center gap-2 text-sm font-medium text-[color:var(--text-primary)]">
            <img
              src="/favicon-32x32.png"
              alt=""
              width={24}
              height={24}
              className="rounded-[var(--radius-sm)]"
            />
            {adminCopy.shell.appName}
          </p>
          <h1 className="t-h1 mt-4">{copy.title}</h1>
          <p className="mt-3 text-sm text-[color:var(--text-secondary)]">
            {copy.ownerOnly}
          </p>
          {refused && (
            <p
              role="alert"
              className="mt-4 rounded-[var(--radius-md)] border border-[color:var(--accent-danger)] px-3 py-2 text-sm text-[color:var(--accent-danger)]"
            >
              {copy.accessDenied}
            </p>
          )}
          <button
            type="button"
            className="ai-button ai-button-primary mt-6 w-full"
            onClick={() => {
              void signIn("google", { callbackUrl: "/admin/ingestion" });
            }}
          >
            {copy.continueWithGoogle}
          </button>
        </section>
      </main>
    </>
  );
}

// Server-rendered only to read the Admin language cookie, so sign-in renders
// in the language the owner chose.
export const getServerSideProps: GetServerSideProps<AdminLocaleProps> = async (
  context,
) => {
  const { adminLocale, adminViaGateway } = readAdminLocale(context.req);
  return { props: { adminLocale, adminViaGateway } };
};
