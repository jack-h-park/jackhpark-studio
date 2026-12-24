declare module "@mozilla/readability" {
  export class Readability {
    constructor(document: any);
    parse(): {
      title?: string | null;
      textContent?: string | null;
    } | null;
  }
}

declare module "jsdom" {
  import type { Context } from "node:vm";

  export class JSDOM {
    constructor(
      html: string,
      options?: { url?: string; runScripts?: "outside-only" },
    );
    window: Window & Pick<typeof globalThis, "Event">;
    cookieJar: {
      getCookiesSync(url: string): Array<{ key: string; value: string }>;
    };
    getInternalVMContext(): Context;
  }
}

declare module "@supabase/supabase-js" {
  export type PostgrestError = {
    code?: string | null;
    message?: string | null;
  };

  export type SupabaseClient = any;

  export function createClient(
    url: string,
    key: string,
    options?: Record<string, unknown>,
  ): SupabaseClient;
}

declare module "gpt-tokenizer" {
  export function encode(value: string): number[];
  export function decode(tokens: number[]): string;
}
