import { build } from "esbuild";

export const cardPageId = "28299029-c0b4-81ce-8999-d425287d3db6";
export const cardCover = "https://images.unsplash.com/cover.jpg";
export const cardIcon = "https://images.unsplash.com/unused-author.jpg";
export const cardFallback = "https://images.unsplash.com/fallback.jpg?w=1200";

export function cardRecordMap(
  options: { socialImage?: string; title?: string; spaceId?: string } = {},
) {
  return {
    block: {
      [cardPageId]: {
        role: "reader",
        value: {
          id: cardPageId,
          type: "page",
          version: 1,
          alive: true,
          parent_id: "collection-fixture",
          parent_table: "collection",
          created_time: 0,
          last_edited_time: 0,
          ...(options.spaceId ? { space_id: options.spaceId } : {}),
          properties: {
            title: [[options.title ?? "An observable card"]],
            author: [["Fixture Author"]],
            social: options.socialImage ? [[options.socialImage]] : [],
          },
          format: { page_cover: cardCover, page_icon: cardIcon },
        },
      },
    } as Record<string, { role: string; value: Record<string, unknown> }>,
    collection: {
      "collection-fixture": {
        role: "reader",
        value: {
          id: "collection-fixture",
          schema: {
            title: { name: "Name", type: "title" },
            author: { name: "Author", type: "text" },
            social: { name: "Social Image", type: "url" },
          },
        },
      },
    },
    collection_view: {},
    notion_user: {},
    collection_query: {},
    signed_urls: {},
  };
}

export type CardFixture = {
  recordMap: ReturnType<typeof cardRecordMap>;
  reads: string[];
  readOptions: unknown[];
  heads: string[];
  rejected: string[];
  renderOptions: { width: number; height: number } | null;
  /** When set, the stubbed Notion read rejects with this message. */
  readFailure: string | null;
};

export const NOT_FOUND_DIGEST = "NEXT_HTTP_ERROR_FALLBACK;404";

const stubs: Record<string, string> = {
  ky: `export default {async head(url) {
    fixture.heads.push(url);
    if (fixture.rejected.includes(url)) throw new Error('Unavailable image');
    return new Response(null);
  }};`,
  "@/lib/notion-api": `export const notion = {async getPage(id, options) {
    fixture.readOptions.push(options); fixture.reads.push(id);
    if (fixture.readFailure) throw new Error(fixture.readFailure);
    return fixture.recordMap;
  }};`,
  "next/og": `import {renderToStaticMarkup} from 'react-dom/server';
    export class ImageResponse extends Response {
      constructor(element, options) {
        super(renderToStaticMarkup(element));
        fixture.renderOptions = options;
      }
    }`,
  "next/navigation": `export function notFound() {
    throw Object.assign(new Error(${JSON.stringify(NOT_FOUND_DIGEST)}), { digest: ${JSON.stringify(NOT_FOUND_DIGEST)} });
  }`,
  "server-only": "export {};",
  "@/lib/fonts/inter-semibold": "export default new ArrayBuffer(0);",
};

/**
 * Bundles a card entry point with its external boundaries (Notion, image
 * HEAD checks, next/og, the font) replaced by recording stubs, so tests can
 * count reads and inspect the rendered markup without any network access.
 */
export async function bundleWithCardFixture<T>(
  entryPoint: string,
  options: { siteConfig?: Record<string, unknown> } = {},
): Promise<T & { fixture: CardFixture }> {
  const result = await build({
    entryPoints: [entryPoint],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    jsx: "automatic",
    define: {
      "process.env.NEXT_PUBLIC_SITE_CONFIG": JSON.stringify(
        JSON.stringify({
          defaultPageCover: cardFallback,
          ...options.siteConfig,
        }),
      ),
    },
    banner: {
      js: "import {createRequire} from 'node:module'; const require = createRequire(process.cwd() + '/package.json'); const fixture = {recordMap: null, reads: [], readOptions: [], heads: [], rejected: [], renderOptions: null, readFailure: null};",
    },
    footer: { js: "export {fixture};" },
    plugins: [
      {
        name: "social-card-external-boundaries",
        setup(b) {
          b.onResolve(
            {
              filter:
                /^(?:ky|next\/og|next\/navigation|server-only|@\/lib\/(?:notion-api|fonts\/inter-semibold))$/,
            },
            ({ path }) => ({ path, namespace: "fixture" }),
          );
          b.onLoad({ filter: /.*/, namespace: "fixture" }, ({ path }) => ({
            contents: stubs[path] ?? "",
            loader: "js",
            resolveDir: process.cwd(),
          }));
        },
      },
    ],
  });
  const module = (await import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0]!.text + `\n//${Math.random()}`).toString("base64")}`
  )) as T & { fixture: CardFixture };
  module.fixture.recordMap = cardRecordMap();
  return module;
}
