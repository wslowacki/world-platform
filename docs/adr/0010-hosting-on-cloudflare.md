# 0010. Hosting on Cloudflare Workers Static Assets

- Status: Accepted
- Date: 2026-12-14
- Related: [website PRD 3.16 (FR-101)](../../.ai/init/website/website-prd.md#316-pipeline-treści-i-build), [website PRD 3.18 (FR-112)](../../.ai/init/website/website-prd.md#318-ochrona-treści-przed-ai), [website PRD 3.20 (FR-127)](../../.ai/init/website/website-prd.md#320-wydajność), [website PRD 3.23 (FR-144)](../../.ai/init/website/website-prd.md#323-wymagania-niefunkcjonalne), [review A3](../../.ai/init/przeglad-prd-zmiany.md#a3-wdrożenie-strony-deploy-hook-czy-github-actions-p1), [A14](../../.ai/init/przeglad-prd-zmiany.md#a14-csp-z-hashami-per-strona-w-nagłówkach-hostingu-p2), [A15](../../.ai/init/przeglad-prd-zmiany.md#a15-hosting-strony-p3-decyzja)

## Context

The website promotes paid releases, so the host must allow commercial use on a free or cheap plan. The build needs a read-only token to the private content repository, which must never reach the host. The site blocks AI crawlers and needs a strict CSP. Vercel's Hobby plan excludes commercial use.

## Decision

- The website and the public Storybook are hosted on Cloudflare Workers Static Assets.
- GitHub Actions builds the static export and deploys the finished artifact with `wrangler`; the content token exists only in the CI runner.
- A push to `main` in the content repository triggers a rebuild through `repository_dispatch`, authenticated by a GitHub App with a short-lived token; the ruleset on `main` makes a leaked token useless for changing code.
- Per-page CSP is a `<meta>` tag, so the host's 100-rule header limit is never reached; a small Worker handles the `Accept-Language` redirect on `/`; AI crawlers are blocked by Cloudflare's managed rule plus a generated WAF rule.
- Real-user metrics use `web-vitals` sending to an endpoint in the same Worker, keeping the CSP at `'self'`.

## Alternatives considered

| Option                   | Why not                                                      |
| ------------------------ | ------------------------------------------------------------ |
| Vercel Hobby             | Non-commercial use only.                                     |
| Vercel Pro               | Paid, and builds inside Vercel would need the content token. |
| GitHub Pages             | No custom headers, redirects or bot blocking.                |
| Cloudflare Web Analytics | Third-party script would need a CSP exception.               |

## Consequences

- Free commercial hosting, built-in bot protection, and a deployment model where the host never sees private content.
- Deployment and preview logic live in our workflows rather than a platform integration.

## Revisit when

The site needs server rendering ([0009](0009-website-static-first.md)) and Workers or Pages Functions turn out to be a poor fit for Next.js server features.
