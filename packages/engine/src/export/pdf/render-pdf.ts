import type { Browser, LaunchOptions } from 'playwright';
import { resolveAsset } from './assets.js';

/**
 * Origin the page is served from. The `.invalid` top-level domain never
 * resolves (RFC 2606), so nothing can reach the network even if routing failed.
 */
export const PDF_ORIGIN = 'http://pdf.invalid';

/**
 * Playwright starts Chromium with `--no-sandbox` unless `chromiumSandbox` is
 * true. The sandbox stays on everywhere, including CI and containers (engine
 * PRD FR-124); turning it off is the owner's decision, never a code default.
 */
export const PDF_LAUNCH_OPTIONS = {
  chromiumSandbox: true,
  headless: true,
} as const satisfies LaunchOptions;

export interface RenderPdfOptions {
  /** Directory with the fonts, images and CSS the HTML references by relative URL. */
  assetsDir: string;
}

export interface RenderPdfResult {
  pdf: Uint8Array;
  /** Requests the page attempted outside the build's assets; all were blocked. */
  blockedRequests: string[];
}

const INSTALL_HINT =
  'PDF export needs Playwright and Chromium. Install them with `npm install playwright` and `npx playwright install chromium --only-shell`.';

async function loadPlaywright(): Promise<typeof import('playwright')> {
  // Loaded on demand so every other command works without Playwright (FR-128).
  try {
    return await import('playwright');
  } catch (error) {
    throw new Error(INSTALL_HINT, { cause: error });
  }
}

/** Launches Chromium with the sandbox enabled. Callers must close the browser. */
export async function launchPdfBrowser(): Promise<Browser> {
  const { chromium } = await loadPlaywright();
  return chromium.launch(PDF_LAUNCH_OPTIONS);
}

/**
 * Prints an HTML document to PDF in an isolated Chromium (FR-124): page
 * JavaScript is off, and every request except the document itself and files
 * inside `assetsDir` is aborted. Page size and margins come from the CSS
 * `@page` rules.
 */
export async function renderPdf(
  html: string,
  { assetsDir }: RenderPdfOptions,
): Promise<RenderPdfResult> {
  const blockedRequests: string[] = [];
  const browser = await launchPdfBrowser();
  try {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      serviceWorkers: 'block',
    });
    await context.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== PDF_ORIGIN) {
        blockedRequests.push(url.href);
        return route.abort('blockedbyclient');
      }
      if (url.pathname === '/') {
        return route.fulfill({
          contentType: 'text/html; charset=utf-8',
          body: html,
        });
      }
      const file = await resolveAsset(assetsDir, url.pathname);
      if (!file) {
        blockedRequests.push(url.href);
        return route.fulfill({ status: 404 });
      }
      return route.fulfill({ path: file });
    });

    const page = await context.newPage();
    await page.goto(`${PDF_ORIGIN}/`, { waitUntil: 'load' });
    const pdf = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
      outline: true,
      tagged: true,
    });
    return { pdf: new Uint8Array(pdf), blockedRequests };
  } finally {
    await browser.close();
  }
}
