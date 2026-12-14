# 0009. Website: static export first

- Status: Accepted
- Date: 2026-12-14
- Related: [website PRD 3.20 (FR-123–FR-127)](../../.ai/init/website/website-prd.md#320-wydajność), [website PRD 3.21 (FR-128)](../../.ai/init/website/website-prd.md#321-bezpieczeństwo), [website tech stack 6.1](../../.ai/init/website/website-tech-stack.md#61-framework-i-renderowanie), [website tech stack 8](../../.ai/init/website/website-tech-stack.md#8-hosting-i-wdrożenie)

## Context

The world website serves a lexicon, short stories and a playable game to anonymous visitors, mostly on phones. Targets: Lighthouse 95+ on mobile, strict CSP, no cookies, and content rebuilt when the private content repository changes. Nothing in the MVP depends on the request (no accounts, no personalisation).

## Decision

Next.js (App Router) with `output: 'export'`: every page is generated at build time as static files, content pages are Server Components with minimal client JavaScript, and the game player loads only on the game route. Redirects, headers and the per-page CSP that Next.js cannot emit in export mode are generated after the build (CSP as a `<meta>` tag with script hashes, other headers through the host's static configuration).

The architecture avoids export-only shortcuts, so moving to hybrid rendering later does not mean a rewrite: the content layer, components and CSP approach also work with server rendering.

## Alternatives considered

| Option                                | Why not                                                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Server rendering on every request     | Server cost and complexity with no benefit while all content is public and identical for everyone.                     |
| Incremental static regeneration       | Requires a Next.js-aware host and server runtime for content that changes only on deploy.                              |
| Another static site generator (Astro) | Fine for pages, but the player and design system are React; Next.js keeps one framework and a path to server features. |

## Consequences

- Best possible TTFB and LCP, no server code to secure, and portability between static hosts.
- Server features of Next.js (request-time data, Server Actions, middleware) are not used in the MVP.

## Revisit when

Stage 2 introduces content for paying supporters (Patreon), which needs authentication and per-request rendering.
