// Checks relative links and heading anchors in the repository's Markdown files.
// Run through `pnpm nx test @platform/docs-check`; CI runs it whenever a `.md` file changes.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

/** Files that contain intentional placeholder links. */
const IGNORED_FILES = new Set(['docs/adr/template.md']);

/** Removes fenced code blocks and inline code, where link syntax is not a link. */
export function stripCode(markdown) {
  return markdown
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

/**
 * GitHub's heading anchor: lowercase, drop characters other than letters,
 * digits, `_`, `-` and spaces, then turn spaces into hyphens. Letters outside
 * ASCII (Polish diacritics) are kept.
 * @param {string} heading
 */
export function slugify(heading) {
  return heading
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\- ]/gu, '')
    .replace(/ /g, '-');
}

/**
 * Anchors defined by the headings of a Markdown document, with GitHub's
 * `-1`, `-2` suffixes for repeated headings.
 * @param {string} markdown
 * @returns {Set<string>}
 */
export function headingAnchors(markdown) {
  const anchors = new Set();
  const seen = new Map();
  for (const line of markdown
    .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
    .split('\n')) {
    const match = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (!match) continue;
    const base = slugify(match[1]);
    const count = seen.get(base) ?? 0;
    anchors.add(count === 0 ? base : `${base}-${count}`);
    seen.set(base, count + 1);
  }
  return anchors;
}

/**
 * Relative link targets in a Markdown document (links and images, code excluded).
 * @param {string} markdown
 * @returns {string[]}
 */
export function extractLinks(markdown) {
  const links = [];
  for (const match of stripCode(markdown).matchAll(
    /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g,
  )) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // http:, https:, mailto:, ...
    links.push(target);
  }
  return links;
}

/**
 * Finds broken relative links and anchors.
 * @param {string} root repository root
 * @param {string[]} files Markdown files relative to root
 * @returns {{ file: string, link: string, problem: string }[]}
 */
export function findBrokenLinks(root, files) {
  const anchorCache = new Map();
  const anchorsOf = (path) => {
    if (!anchorCache.has(path))
      anchorCache.set(path, headingAnchors(readFileSync(path, 'utf8')));
    return anchorCache.get(path);
  };

  const problems = [];
  for (const file of files) {
    if (IGNORED_FILES.has(file)) continue;
    const absolute = join(root, file);
    for (const link of extractLinks(readFileSync(absolute, 'utf8'))) {
      const [pathPart, anchor] = link.split('#');
      const target = pathPart
        ? resolve(dirname(absolute), decodeURIComponent(pathPart))
        : absolute;
      if (!existsSync(target)) {
        problems.push({
          file,
          link,
          problem: `missing ${relative(root, target)}`,
        });
        continue;
      }
      if (anchor && target.endsWith('.md') && statSync(target).isFile()) {
        if (!anchorsOf(target).has(decodeURIComponent(anchor))) {
          problems.push({ file, link, problem: `no heading for #${anchor}` });
        }
      }
    }
  }
  return problems;
}

/** Markdown files tracked by git (respects .gitignore). */
export function trackedMarkdownFiles(root) {
  return execFileSync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '*.md'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  )
    .split('\n')
    .filter(Boolean);
}
