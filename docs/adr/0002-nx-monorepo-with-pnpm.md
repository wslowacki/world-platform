# 0002. Nx monorepo with pnpm workspaces

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 1.2](../../.ai/init/engine/engine-prd.md#12-umiejscowienie-i-dystrybucja), [engine PRD 1.3](../../.ai/init/engine/engine-prd.md#13-architektura-na-poziomie-produktu), [website tech stack 2](../../.ai/init/website/website-tech-stack.md#2-fundament-wspólny-z-silnikiem), [studio tech stack 2](../../.ai/init/studio/studio-tech-stack.md#2-fundament-wspólny-z-monorepo)

## Context

The platform consists of a game engine with a CLI, a React design system and player, a Next.js website, and later an Angular studio, a NestJS API and an Electron app. The engine defines versioned contracts (content format, game bundle, save state, validation report) that every other part consumes; a contract change must land together with its consumers. One person maintains everything, so CI time and setup effort matter.

## Decision

One public monorepo managed by Nx with pnpm workspaces:

- Projects live in `apps/` and `packages/`; tools in `tools/`. Internal dependencies use `workspace:*`; nothing is published to npm.
- Nx plugins infer `build`, `typecheck`, `lint` and `test` from configuration files; CI and the `pre-push` hook run `nx affected`.
- Architectural boundaries are code: every project has a `scope:*` tag and `@nx/enforce-module-boundaries` limits which scopes may depend on which (see [0004](0004-engine-entry-points-and-boundaries.md)).
- pnpm provides strict `node_modules` and supply-chain defaults: install scripts only for packages listed in `allowBuilds`, a minimum release age, exact versions.

## Alternatives considered

| Option                            | Why not                                                                              |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| Separate repositories per product | Contract changes would need coordinated releases across repositories.                |
| pnpm workspaces without Nx        | No task graph, cache or `affected`; boundaries would rely on discipline.             |
| Turborepo                         | Good caching, but no generators for Angular and NestJS and no module-boundary rules. |

## Consequences

- One CI pipeline checks every consumer of a contract change.
- Nx becomes a core dependency whose supported versions constrain others (TypeScript, Storybook; see [0013](0013-toolchain-versions.md)).

## Revisit when

Parts of the platform need independent release cycles or access control (for example a private commercial package).
