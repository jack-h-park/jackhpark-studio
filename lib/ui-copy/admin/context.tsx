import { createContext, type ReactNode, useContext } from "react";

import { type AdminCopy, adminCopyFor } from "./index";
import { type AdminLocale, DEFAULT_ADMIN_LOCALE } from "./locale";

// English when nothing provides a locale, the same as the default: render
// tests mount Admin components bare and assert English.
const AdminLocaleContext = createContext<AdminLocale>(DEFAULT_ADMIN_LOCALE);

/**
 * Mounted once in `_app` with the language an Admin page's
 * `getServerSideProps` read from the `jhp_lang` cookie (`withAdminLocale`).
 * Public pages pass no language and are never read in it.
 */
export function AdminLocaleProvider({
  locale,
  children,
}: {
  locale: AdminLocale;
  children: ReactNode;
}) {
  return (
    <AdminLocaleContext.Provider value={locale}>
      {children}
    </AdminLocaleContext.Provider>
  );
}

export function useAdminLocale(): AdminLocale {
  return useContext(AdminLocaleContext);
}

/** Admin's copy in the interface language. */
export function useAdminCopy(): AdminCopy {
  return adminCopyFor(useAdminLocale());
}
