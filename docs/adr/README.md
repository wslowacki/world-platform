# Architecture Decision Records

Why the platform is built the way it is. Each record follows [`template.md`](template.md); accepted records are not rewritten, a changed decision gets a new record that supersedes the old one. Requirements referenced here live in [`.ai/init/`](../../.ai/init/) (Polish).

| #                                                        | Decision                                                                | Area                    | Status   |
| -------------------------------------------------------- | ----------------------------------------------------------------------- | ----------------------- | -------- |
| [0001](0001-record-architecture-decisions.md)            | Record architecture decisions                                           | Process                 | Accepted |
| [0002](0002-nx-monorepo-with-pnpm.md)                    | Nx monorepo with pnpm workspaces                                        | Repository              | Accepted |
| [0003](0003-eslint-as-the-only-linter.md)                | ESLint as the only linter                                               | Tooling                 | Accepted |
| [0004](0004-engine-entry-points-and-boundaries.md)       | Engine with three entry points and no internal dependencies             | Engine                  | Accepted |
| [0005](0005-content-format-markdown-yaml-directives.md)  | Content format: Markdown with YAML front matter and language directives | Engine                  | Accepted |
| [0006](0006-pdf-with-chromium-paged-media.md)            | PDF export with Chromium and native CSS Paged Media, Typst as plan B    | Engine                  | Accepted |
| [0007](0007-raster-only-illustrations-in-mvp.md)         | Raster-only illustrations in the MVP                                    | Engine, security        | Accepted |
| [0008](0008-own-seeded-random-number-generator.md)       | Own seeded random number generator                                      | Engine                  | Accepted |
| [0009](0009-website-static-first.md)                     | Website: static export first                                            | Website                 | Accepted |
| [0010](0010-hosting-on-cloudflare.md)                    | Hosting on Cloudflare Workers Static Assets                             | Website, infrastructure | Accepted |
| [0011](0011-no-micro-frontends.md)                       | No micro-frontends                                                      | Architecture            | Accepted |
| [0012](0012-studio-state-ngrx-signal-store-and-rxjs.md)  | Studio state: NgRx Signal Store and RxJS                                | Studio                  | Accepted |
| [0013](0013-toolchain-versions.md)                       | Toolchain versions: Node 26, TypeScript 6, Storybook 10                 | Tooling                 | Accepted |
| [0014](0014-agents-md-as-single-source-for-ai-agents.md) | `AGENTS.md` and Agent Skills as the single source for AI agents         | Process                 | Accepted |
