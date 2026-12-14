# 0008. Own seeded random number generator

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.10 (FR-071)](../../.ai/init/engine/engine-prd.md#310-runtime-maszyna-stanów), [engine PRD 5.17 (US-092)](../../.ai/init/engine/engine-prd.md#517-architektura-i-jakość), [engine tech stack 5](../../.ai/init/engine/engine-tech-stack.md#5-runtime-i-analiza)

## Context

Dice rolls in the runtime, the simulator and the PDF paragraph shuffle all need randomness. The sequence for a given seed must never change: saved games resume mid-roll, test fixtures and simulation reports depend on seeds, and PDF paragraph numbers must stay stable between builds. A dependency update that changed the algorithm or its output would silently break all of them.

## Decision

The engine contains its own xoshiro128** implementation (about 30 lines), with its state serialized inside the game state. Integers in a range use rejection sampling (no modulo bias); shuffling uses Fisher–Yates. Frozen test vectors (known seed → known sequence) guard the output. The runtime never uses `Math.random` or `Date`. Changing the algorithm requires a new save-format version.

## Alternatives considered

| Option                                        | Why not                                                                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| A library such as `pure-rand` or `seedrandom` | Output could change with a dependency update; the guarantee would depend on someone else's release discipline. |
| `Math.random`                                 | Not seedable, not reproducible.                                                                                |
| Web Crypto                                    | Not seedable; unsuitable for deterministic replays.                                                            |

## Consequences

- Reproducible saves, tests and simulations, enforced by tests rather than by version pinning.
- A small piece of numeric code to own and keep correct (distribution test on a large sample).

## Revisit when

Never for convenience; only with a new save-format version if the generator proves statistically inadequate.
