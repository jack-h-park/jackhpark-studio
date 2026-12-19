// Maps a failed chat request to the notice a visitor sees. The public chat is
// visitor-facing, so the headline says what failed and what to do; the
// technical reason (HTTP status, error code) stays one step away in `detail`.
// Raw server messages never reach the notice: on a 500 the server returns the
// thrown error's text, which can name internals. They are logged instead.

export type ChatErrorKind =
  | "network"
  | "rate_limited"
  | "timeout"
  | "server"
  | "request"
  | "cancelled"
  | "unknown";

export type ChatErrorNotice = {
  kind: ChatErrorKind;
  /** What failed, in one sentence. */
  title: string;
  /** What the visitor can do next. */
  hint: string;
  /** Technical reason for the details disclosure; never a raw server message. */
  detail?: string;
};

export const CHAT_ERROR_COPY: Record<
  ChatErrorKind,
  Pick<ChatErrorNotice, "title" | "hint">
> = {
  network: {
    title: "Couldn't reach JackGPT.",
    hint: "Check your internet connection, then try again.",
  },
  // Same wording the server sends with its 429, which already reads well.
  rate_limited: {
    title: "The assistant is receiving too many requests right now.",
    hint: "Please wait a moment and try again.",
  },
  timeout: {
    title: "JackGPT took too long to respond.",
    hint: "Try again in a moment.",
  },
  server: {
    title: "JackGPT couldn't answer this time.",
    hint: "Something went wrong on our side. Try again in a moment.",
  },
  request: {
    title: "Your message couldn't be sent.",
    hint: "Try again, or start a new chat if it keeps happening.",
  },
  cancelled: {
    title: "The request was cancelled.",
    hint: "Send your message again when you're ready.",
  },
  unknown: {
    title: "Something went wrong while sending your message.",
    hint: "Please try again.",
  },
};

export class ChatRequestError extends Error {
  status?: number;
  code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = "ChatRequestError";
    this.status = status;
    this.code = code;
  }
}

const NETWORK_ERROR_FRAGMENTS = [
  "failed to fetch",
  "networkerror",
  "network error",
  "connection error",
  "load failed",
];

export const isLikelyNetworkError = (message: string): boolean => {
  const lower = message.toLowerCase();
  return NETWORK_ERROR_FRAGMENTS.some((fragment) => lower.includes(fragment));
};

const notice = (kind: ChatErrorKind, detail?: string): ChatErrorNotice => ({
  kind,
  ...CHAT_ERROR_COPY[kind],
  ...(detail ? { detail } : {}),
});

const describeStatus = (status: number, code?: string): string =>
  code ? `HTTP ${status} · ${code}` : `HTTP ${status}`;

export function toChatErrorNotice(error: unknown): ChatErrorNotice {
  if (error instanceof DOMException && error.name === "AbortError") {
    return notice("cancelled");
  }

  if (error instanceof ChatRequestError && typeof error.status === "number") {
    const { status, code } = error;
    const detail = describeStatus(status, code);
    if (status === 429 || code === "RATE_LIMITED") {
      return notice("rate_limited", detail);
    }
    if (status === 504 || status === 408) return notice("timeout", detail);
    if (status >= 500) return notice("server", detail);
    if (status >= 400) return notice("request", detail);
    return notice("unknown", detail);
  }

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  if (message && isLikelyNetworkError(message)) {
    return notice("network", "The request did not reach the server.");
  }
  return notice("unknown");
}

/** Plain-text form, used for the message content (copy, export, history). */
export const chatErrorNoticeText = (n: ChatErrorNotice): string =>
  `${n.title} ${n.hint}`;

/**
 * The notice to render for an error message. Messages restored from a session
 * saved before notices existed carry only their old content, which could be a
 * raw server message or developer wording; they get the generic notice.
 */
export function resolveChatErrorNotice(message: {
  error?: ChatErrorNotice;
}): ChatErrorNotice {
  return message.error ?? notice("unknown");
}
