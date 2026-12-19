import { chatConfigCopy } from "./chat-config";
import { type Messages } from "./define";
import { documentsCopy } from "./documents";
import { ingestionCopy } from "./ingestion";
import { interviewBankCopy } from "./interview-bank";
import { chatConfigCopyKo } from "./ko/chat-config";
import { documentsCopyKo } from "./ko/documents";
import { ingestionCopyKo } from "./ko/ingestion";
import { interviewBankCopyKo } from "./ko/interview-bank";
import { shellCopyKo } from "./ko/shell";
import { signInCopyKo } from "./ko/sign-in";
import { statesCopyKo } from "./ko/states";
import { type AdminLocale } from "./locale";
import { shellCopy } from "./shell";
import { signInCopy } from "./sign-in";
import { statesCopy } from "./states";

export type { CopyLeaf, CopyTree, Messages } from "./define";

/**
 * Every string Admin shows in English, the reference catalog, keyed
 * `area.surface.element`. Areas are the Admin sections plus the shell, sign-in
 * and the shared view states.
 */
const adminCopyEn = {
  shell: shellCopy,
  signIn: signInCopy,
  states: statesCopy,
  ingestion: ingestionCopy,
  documents: documentsCopy,
  interviewBank: interviewBankCopy,
  chatConfig: chatConfigCopy,
} as const;

/** Admin's copy in one language. Components read it with `useAdminCopy()`. */
export type AdminCopy = Messages<typeof adminCopyEn>;

const adminCopyKo: AdminCopy = {
  shell: shellCopyKo,
  signIn: signInCopyKo,
  states: statesCopyKo,
  ingestion: ingestionCopyKo,
  documents: documentsCopyKo,
  interviewBank: interviewBankCopyKo,
  chatConfig: chatConfigCopyKo,
};

/** Both catalogs, for the checks in test/admin-copy-catalog.test.ts. */
export const adminCatalog: Readonly<Record<AdminLocale, AdminCopy>> = {
  en: adminCopyEn,
  ko: adminCopyKo,
};

/** Admin's copy in `locale`. */
export function adminCopyFor(locale: AdminLocale): AdminCopy {
  return adminCatalog[locale];
}
