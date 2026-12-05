import { chatConfigCopy } from "./chat-config";
import { documentsCopy } from "./documents";
import { ingestionCopy } from "./ingestion";
import { interviewBankCopy } from "./interview-bank";
import { shellCopy } from "./shell";
import { signInCopy } from "./sign-in";
import { statesCopy } from "./states";

export type { CopyLeaf, CopyTree } from "./define";

/**
 * Every string Admin shows, keyed `area.surface.element`. Areas are the Admin
 * sections plus the shell, sign-in and the shared view states.
 */
export const adminCopy = {
  shell: shellCopy,
  signIn: signInCopy,
  states: statesCopy,
  ingestion: ingestionCopy,
  documents: documentsCopy,
  interviewBank: interviewBankCopy,
  chatConfig: chatConfigCopy,
} as const;
