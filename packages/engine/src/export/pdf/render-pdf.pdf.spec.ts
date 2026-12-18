// Needs Chromium: runs in the `test-pdf` target, not in `test`.
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  launchPdfBrowser,
  PDF_LAUNCH_OPTIONS,
  renderPdf,
} from './render-pdf.js';

const STYLE = `
@page { size: A5; margin: 15mm; }
.paragraph { break-before: page; }
`;

const document = (body: string) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Sandbox test</title>
    <link rel="stylesheet" href="theme.css" />
  </head>
  <body>${body}</body>
</html>`;

const GAME = document(`
  <section class="paragraph" id="p1">
    <h1>1</h1>
    <p>Placeholder text. Go to <a href="#p2">2</a>.</p>
  </section>
  <section class="paragraph" id="p2">
    <h1>2</h1>
    <p>Placeholder text. The end.</p>
  </section>`);

// Chromium writes page, link and outline dictionaries as plain PDF objects.
const pdfText = (pdf: Uint8Array) => Buffer.from(pdf).toString('latin1');
const countPages = (text: string) =>
  text.match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
const mediaBox = (text: string) =>
  (text.match(/\/MediaBox\s*\[([^\]]+)\]/)?.[1] ?? '')
    .trim()
    .split(/\s+/)
    .slice(2)
    .map(Number);

describe('renderPdf', () => {
  let assetsDir: string;

  beforeAll(async () => {
    assetsDir = await mkdtemp(join(tmpdir(), 'engine-pdf-'));
    await writeFile(join(assetsDir, 'theme.css'), STYLE);
  });

  afterAll(() => rm(assetsDir, { recursive: true, force: true }));

  it('prints a tagged A5 PDF with pages, links and bookmarks', async () => {
    const { pdf, blockedRequests } = await renderPdf(GAME, { assetsDir });
    const text = pdfText(pdf);

    expect(text.startsWith('%PDF-')).toBe(true);
    expect(countPages(text)).toBe(2);
    // A5 from the local stylesheet proves the asset was served
    // (148 × 210 mm = 419.5 × 595.3 pt; Chromium rounds to whole points).
    const [width, height] = mediaBox(text);
    expect(Math.abs(width - 419.5)).toBeLessThan(1);
    expect(Math.abs(height - 595.3)).toBeLessThan(1);
    expect(text).toContain('/Link');
    expect(text).toContain('/Outlines');
    expect(text).toContain('/StructTreeRoot');
    expect(blockedRequests).toEqual([]);
  });

  it('blocks every request outside the assets directory', async () => {
    const html = document(`
      <img src="https://example.com/tracker.png" alt="" />
      <link rel="stylesheet" href="http://127.0.0.1:9/remote.css" />
      <img src="missing.png" alt="" />`);

    const { pdf, blockedRequests } = await renderPdf(html, { assetsDir });

    expect(pdfText(pdf).startsWith('%PDF-')).toBe(true);
    expect(blockedRequests).toEqual(
      expect.arrayContaining([
        'https://example.com/tracker.png',
        'http://127.0.0.1:9/remote.css',
        'http://pdf.invalid/missing.png',
      ]),
    );
  });

  it('does not run page JavaScript', async () => {
    const html = document(`
      <p>Placeholder text.</p>
      <script>new Image().src = 'https://script.example/ran';</script>`);

    const { blockedRequests } = await renderPdf(html, { assetsDir });

    expect(blockedRequests).not.toContain('https://script.example/ran');
  });

  it('runs Chromium with the sandbox enabled', async () => {
    expect(PDF_LAUNCH_OPTIONS.chromiumSandbox).toBe(true);

    // On Linux, Chromium refuses to start when it cannot set up a sandbox, so a
    // successful launch is the main proof; the process list confirms that
    // Playwright did not add --no-sandbox.
    const browser = await launchPdfBrowser();
    try {
      const chromiumProcesses = execFileSync('ps', ['-A', '-o', 'args='], {
        encoding: 'utf8',
      })
        .split('\n')
        .filter((line) => line.includes('ms-playwright'));

      expect(chromiumProcesses.length).toBeGreaterThan(0);
      for (const line of chromiumProcesses) {
        expect(line).not.toContain('--no-sandbox');
      }
    } finally {
      await browser.close();
    }
  });
});
