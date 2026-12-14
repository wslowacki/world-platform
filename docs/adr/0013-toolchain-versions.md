# 0013. Toolchain versions: Node 26, TypeScript 6, Storybook 10

- Status: Accepted
- Date: 2026-12-14
- Related: [0002](0002-nx-monorepo-with-pnpm.md), [`renovate.json`](../../renovate.json), [engine tech stack 2](../../.ai/init/engine/engine-tech-stack.md#2-fundament)

## Context

The tech stacks say to start with the newest stable versions. When the monorepo was created (December 2026), the newest releases were not all usable together: TypeScript 7 (the native compiler) was released but not supported by Nx 24, typescript-eslint 8 or Angular 22; Storybook 11 had just shipped but `@nx/storybook` supported versions below 11. Node 26 had become the active LTS in October 2026.

## Decision

- Node 26 LTS (`.nvmrc`), pnpm 12, Nx 24, TypeScript 6.0, ESLint 10, Vitest 5, Storybook 10.
- All dependency versions are pinned exactly; Renovate proposes updates after a minimum release age and is blocked from TypeScript 7.
- Node major versions and the `engines` range change only by decision, not by automated PRs.

## Alternatives considered

| Option                             | Why not                                                                           |
| ---------------------------------- | --------------------------------------------------------------------------------- |
| TypeScript 7 now                   | Linting, Nx and the Angular compiler would break or need unsupported workarounds. |
| Storybook 11 without the Nx plugin | Manual configuration of what the plugin provides, for features not needed yet.    |
| Node 24 (as in the first drafts)   | Older LTS line with no reason to stay on it.                                      |

## Consequences

- A supported, coherent toolchain; upgrades arrive as reviewed PRs.
- Two known upgrades are pending and tracked: TypeScript 7 and Storybook 11.

## Revisit when

Nx, typescript-eslint and Angular declare support for TypeScript 7, or `@nx/storybook` supports Storybook 11.
