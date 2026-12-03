/* eslint-disable @typescript-eslint/no-floating-promises */

import assert from "node:assert";
import { describe, it } from "node:test";

import {
  CHAT_ERROR_COPY,
  chatErrorNoticeText,
  ChatRequestError,
  resolveChatErrorNotice,
  toChatErrorNotice,
} from "../lib/chat/chat-error";

describe("toChatErrorNotice", () => {
  it("maps a fetch failure to the network notice, without dev-server advice", () => {
    const n = toChatErrorNotice(new TypeError("Failed to fetch"));
    assert.equal(n.kind, "network");
    assert.equal(n.title, CHAT_ERROR_COPY.network.title);
    assert.doesNotMatch(chatErrorNoticeText(n), /dev server/i);
  });

  it("recognises Safari's network failure wording", () => {
    assert.equal(
      toChatErrorNotice(new TypeError("Load failed")).kind,
      "network",
    );
  });

  it("maps 429 and the RATE_LIMITED code to the rate-limit notice", () => {
    const byStatus = toChatErrorNotice(
      new ChatRequestError("anything", 429, "RATE_LIMITED"),
    );
    assert.equal(byStatus.kind, "rate_limited");
    assert.equal(byStatus.detail, "HTTP 429 · RATE_LIMITED");
    assert.equal(
      chatErrorNoticeText(byStatus),
      "The assistant is receiving too many requests right now. Please wait a moment and try again.",
    );
    const byCode = toChatErrorNotice(
      new ChatRequestError("x", 503, "RATE_LIMITED"),
    );
    assert.equal(byCode.kind, "rate_limited");
  });

  it("keeps a raw server message out of every visitor-facing field", () => {
    const raw = "Server configuration missing Supabase URL or service key";
    const n = toChatErrorNotice(new ChatRequestError(raw, 500));
    assert.equal(n.kind, "server");
    assert.equal(n.detail, "HTTP 500");
    for (const field of [n.title, n.hint, n.detail ?? ""]) {
      assert.doesNotMatch(field, /Supabase/);
    }
  });

  it("maps 504 to the timeout notice", () => {
    const n = toChatErrorNotice(
      new ChatRequestError(
        "Chat request timed out before handler started",
        504,
      ),
    );
    assert.equal(n.kind, "timeout");
    assert.equal(n.detail, "HTTP 504");
  });

  it("maps other 4xx responses to the request notice", () => {
    const n = toChatErrorNotice(
      new ChatRequestError(
        "messages array with at least one entry is required",
        400,
      ),
    );
    assert.equal(n.kind, "request");
    assert.doesNotMatch(n.title + n.hint, /messages array/);
  });

  it("maps an abort to the cancelled notice", () => {
    const n = toChatErrorNotice(new DOMException("aborted", "AbortError"));
    assert.equal(n.kind, "cancelled");
  });

  it("falls back to the generic notice for anything else", () => {
    const n = toChatErrorNotice(
      new Error("Cannot read properties of undefined"),
    );
    assert.equal(n.kind, "unknown");
    assert.equal(n.detail, undefined);
    assert.doesNotMatch(n.title, /undefined/);
    assert.equal(toChatErrorNotice(42).kind, "unknown");
  });
});

describe("resolveChatErrorNotice", () => {
  it("uses the stored notice when present", () => {
    const error = toChatErrorNotice(new ChatRequestError("x", 500));
    assert.deepEqual(resolveChatErrorNotice({ error }), error);
  });

  it("gives a restored legacy message the generic notice, not its old text", () => {
    const n = resolveChatErrorNotice({});
    assert.equal(n.kind, "unknown");
    assert.equal(n.title, CHAT_ERROR_COPY.unknown.title);
  });
});
