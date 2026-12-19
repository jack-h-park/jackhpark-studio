import type { Messages } from "../define";
import type { signInCopy } from "../sign-in";

/** /admin/sign-in: the owner-only Google sign-in card. */
export const signInCopyKo: Messages<typeof signInCopy> = {
  page: "로그인",
  title: "Admin 로그인",
  ownerOnly:
    "Admin은 사이트 소유자 전용입니다. 소유자의 Google 계정으로 로그인하세요. 다른 계정은 거부됩니다.",
  accessDenied:
    "이 Google 계정은 소유자 계정이 아니므로 Admin을 열 수 없습니다.",
  continueWithGoogle: "Google로 계속하기",
};
