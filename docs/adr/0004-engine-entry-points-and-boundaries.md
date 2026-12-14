# 0004. Engine with three entry points and no internal dependencies

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 1.3](../../.ai/init/engine/engine-prd.md#13-architektura-na-poziomie-produktu), [engine PRD 3.17 (FR-121)](../../.ai/init/engine/engine-prd.md#317-wymagania-niefunkcjonalne), [`packages/engine/AGENTS.md`](../../packages/engine/AGENTS.md)

## Context

The engine runs in very different places: the player in a visitor's browser (where bundle size affects Lighthouse scores), the studio's Web Worker, the CLI and the PDF export in Node. If browser code pulled in the parser, the validator or Node APIs, pages would ship dead weight or break at runtime. The engine is also the platform's centre, so it must not depend on its consumers.

## Decision

- `packages/engine` exposes three entry points through `exports`: `runtime` (state machine, view model, saves), `compiler` (parser, serializer, validator, diff) and `export` (game bundle, PDF; Node only).
- `runtime` and `compiler` compile with their own tsconfigs without DOM or Node types, so `document` or `process` is a type error.
- ESLint forbids `node:*` imports in `runtime` and `compiler`, and imports of `compiler` or `export` from `runtime`.
- The engine's `scope:engine` tag may depend only on itself. Inputs such as the PDF theme from `packages/tokens` are passed in by callers.
- The engine works on an in-memory model; file and database access belong to callers.

## Alternatives considered

| Option                            | Why not                                                                                                   |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- |
| One entry point with tree shaking | Relies on bundler behaviour and side-effect hygiene; one accidental import breaks the guarantee silently. |
| Separate packages per layer       | Three packages to version and wire for one cohesive domain.                                               |

## Consequences

- Each guarantee is enforced twice (compiler and linter), and each was verified by deliberately breaking it.
- Four tsconfig files in the engine and a rule entry per new scope to maintain.

## Revisit when

A fourth runtime environment appears (for example an edge runtime) with constraints the current split does not express.
