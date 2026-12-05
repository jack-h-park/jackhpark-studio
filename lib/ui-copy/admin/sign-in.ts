import { defineCopy } from "./define";

/** /admin/sign-in: the owner-only Google sign-in card. */
export const signInCopy = defineCopy({
  page: "Sign in",
  title: "Sign in to Admin",
  ownerOnly:
    "Admin is for the site owner only. Sign in with the owner's Google account; any other account is turned away.",
  accessDenied:
    "That Google account is not the owner's, so it can't open Admin.",
  continueWithGoogle: "Continue with Google",
});
