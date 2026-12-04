import Head from "next/head";
import { useRouter } from "next/router";
import { signIn } from "next-auth/react";

import { adminTabTitle } from "@/lib/tab-title";

const PAGE_TAB_TITLE = adminTabTitle("Sign in");

export default function AdminSignInPage() {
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
            Admin
          </p>
          <h1 className="t-h1 mt-4">Sign in to Admin</h1>
          <p className="mt-3 text-sm text-[color:var(--text-secondary)]">
            Admin is for the site owner only. Sign in with the owner&apos;s
            Google account; any other account is turned away.
          </p>
          {refused && (
            <p
              role="alert"
              className="mt-4 rounded-[var(--radius-md)] border border-[color:var(--accent-danger)] px-3 py-2 text-sm text-[color:var(--accent-danger)]"
            >
              That Google account is not the owner&apos;s, so it can&apos;t open
              Admin.
            </p>
          )}
          <button
            type="button"
            className="ai-button ai-button-primary mt-6 w-full"
            onClick={() => {
              void signIn("google", { callbackUrl: "/admin/ingestion" });
            }}
          >
            Continue with Google
          </button>
        </section>
      </main>
    </>
  );
}
