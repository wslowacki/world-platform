# 0006. PDF export with Chromium and native CSS Paged Media, Typst as plan B

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.13 (FR-084–FR-092)](../../.ai/init/engine/engine-prd.md#313-eksport-pdf), [engine PRD 3.18 (FR-124)](../../.ai/init/engine/engine-prd.md#318-bezpieczeństwo), [engine tech stack 6](../../.ai/init/engine/engine-tech-stack.md#6-eksport-pdf)

## Context

The same game is sold as a digital PDF (DriveThruRPG) and played in the browser. The PDF needs shuffled numbered paragraphs, clickable links between them, bookmarks, embedded fonts, Polish typography, and the visual identity of the design system. Builds must be deterministic and testable, and must not depend on the network.

## Decision

- `engine/export` renders one HTML document per language and prints it with Playwright's Chromium using native CSS Paged Media (`@page` margin boxes, `break-*`, `page.pdf({ outline: true, tagged: true })`).
- Typography (soft hyphens from `hyphen` patterns, non-breaking spaces after one-letter words, language-specific quotes) is applied to the HTML before rendering, so snapshot tests of the HTML cover it.
- Rendering is isolated: all network requests outside local build assets are blocked, page JavaScript is disabled, and the Chromium sandbox stays on in CI and containers.
- Theme CSS and fonts come from `packages/tokens`, passed in by the caller ([0004](0004-engine-entry-points-and-boundaries.md)).

## Alternatives considered

| Option                          | Why not                                                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Paged.js                        | Slowly maintained, slow on 150–250-page documents; Chromium now covers the needed features natively.                                                        |
| Typst                           | Better typography and running headers, no browser; but a second renderer whose styles do not share the design tokens and no HTML snapshots. Kept as plan B. |
| PDF libraries (pdfkit, pdf-lib) | Manual layout of flowing prose; no reuse of HTML and CSS.                                                                                                   |

## Consequences

- Chromium is a heavy dependency, limited to `engine/export` and loaded dynamically, so the rest of the CLI runs without it.
- Running headers with paragraph ranges ("112–115") are not possible in Chromium (`string-set` is unsupported); the PRD does not require them.
- Running the sandbox in CI and containers needs specific setup (non-root user, Playwright's seccomp profile), proven by a prototype in milestone 1.
- Prototype result (2026-12-18, [PR #43](https://github.com/wslowacki/world-platform/pull/43)): the sandbox runs in both environments, with no `--no-sandbox`.
  - Playwright disables the sandbox by default, so `renderPdf` sets `chromiumSandbox: true` explicitly.
  - Container: the Playwright image as `pwuser` with Playwright's seccomp profile ([`.github/seccomp`](../../.github/seccomp/README.md)) works without changes.
  - Ubuntu runners (23.10 and later) block unprivileged user namespaces through AppArmor, and Chromium aborts with "No usable sandbox!". The owner chose an AppArmor profile that allows user namespaces only for Playwright's Chromium ([`.github/apparmor`](../../.github/apparmor/README.md)); the same profile applies to the content repository's CI and to authors on Ubuntu.

## Revisit when

Print quality falls short of DriveThruRPG requirements, or running headers become a requirement: switch to Typst.
