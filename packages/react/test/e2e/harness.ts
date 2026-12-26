// Drives the built Storybook (storybook-static) in a real Chromium, so the
// interaction tests check the components as the browser renders them: focus,
// keyboard, the DOM Fluent builds and the strings on screen.
//
// Build first, then run a test by its path (these files live outside `bun
// test`'s *.test/*.spec glob, so a plain `bun test` — and CI — never needs a
// Storybook build):
//
//   bun run build-storybook
//   bun test ./packages/react/test/e2e/search-select.e2e.ts

import { chromium, type Page } from "playwright";
import { join } from "node:path";

const DIST =
  process.env.STORYBOOK_STATIC_DIR ?? join(import.meta.dir, "../../../../storybook-static");

export interface Storybook {
  readonly page: Page;
  /** Opens one story, with optional URL args (`multiple:true`, `mode:drawer`…). */
  show(id: string, args?: Record<string, string | number | boolean>): Promise<void>;
}

/** Starts a static server over storybook-static and a browser page on it. */
export async function openStorybook(): Promise<Storybook & { close(): Promise<void> }> {
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const file = Bun.file(join(DIST, new URL(request.url).pathname));
      return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
    },
  });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  return {
    page,
    async show(id, args = {}) {
      const query = Object.entries(args)
        .map(([key, value]) => `${key}:${encodeURIComponent(String(value))}`)
        .join(";");
      const suffix = query ? `&args=${query}` : "";
      await page.goto(`${server.url}iframe.html?id=${id}&viewMode=story${suffix}`, {
        waitUntil: "load",
      });
      await page.waitForFunction(
        () => {
          const root = document.querySelector("#storybook-root");
          return root !== null && root.children.length > 0;
        },
        { timeout: 15_000 },
      );
    },
    async close() {
      await browser.close();
      await server.stop(true);
    },
  };
}

/** Retries `check` until it holds, so a React re-render or a close animation
 *  never makes an assertion flaky. Fails after about two seconds with `message`. */
export async function waitFor(check: () => Promise<boolean>, message: string) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(message);
}
