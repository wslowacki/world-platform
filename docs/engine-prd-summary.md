# World Engine: product requirements (English summary)

This is an English summary of [`.ai/init/engine/engine-prd.md`](../.ai/init/engine/engine-prd.md), the Polish product requirements document for the game engine. It shows how requirements are written in this repository; the Polish original (about 145 functional requirements and 90 user stories) remains the source of truth. Requirement IDs are kept so they can be cross-referenced.

## Problem

Gamebooks written by hand collect errors no author can see without walking every path: dead links, unreachable paragraphs, dead ends, loops with no exit, and mechanics that contradict themselves (a condition on an item nobody can obtain, a dice table with gaps). Every release format (digital PDF, browser game, desktop app) then needs separate manual work on the same text, so each fix risks the versions drifting apart.

## Product

A TypeScript engine that turns game content (Markdown files with structured front matter) into an in-memory model, validates its structure and mechanics, plays it, and builds every release format from the same source: a JSON game bundle for the players and a digital PDF.

- **Users:** the author (writes content, validates, previews, simulates, builds), the platform developer (integrates the engine into the website, studio, API and desktop app), and CI pipelines.
- **Architecture:** three entry points with different runtimes (`runtime`, `compiler`, `export`); the core works only on the in-memory model; file and database access belong to callers. See [ADR 0004](adr/0004-engine-entry-points-and-boundaries.md).
- **Contracts owned by the engine**, each a versioned zod schema: content format, game bundle, save state, validation report, field metadata for the studio's forms.

## Requirements by area

| Area                            | IDs            | Highlights                                                                                                                                                                                                                              |
| ------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game model and format           | FR-001–FR-013  | One file per paragraph with a stable ID; choices, conditions and effects are declarative structure, prose is a restricted Markdown subset; effects only on entering a paragraph so printed choices never reveal outcomes.               |
| Configuration and libraries     | FR-014–FR-026  | Per-game configuration (stats, items, code words, endings, game-over text); shared libraries imported with namespaced IDs, no inheritance.                                                                                              |
| Mechanics modules               | FR-027–FR-035  | Stats, dice (range tables and stat tests), code words, items; each module brings its schema, runtime behaviour, validation rules, text templates and print representation.                                                              |
| Languages and illustrations     | FR-036–FR-045a | Structure exists once for all languages; completeness is validated per language; illustration paths are sandboxed and raster-only in the MVP.                                                                                           |
| Parser, serializer, tools       | FR-046–FR-054  | `parse` from a `{path: text}` map, canonical `serialize` with `parse(serialize(m)) = m`, `diff`, `format`, `rename`.                                                                                                                    |
| Validator                       | FR-055–FR-066  | Fast (static) and full (state-space) modes; strict mode for sales PDFs blocks errors and planned illustrations, while warnings need explicit approval; state errors are reported only with a witness path replayed in the real runtime. |
| Runtime                         | FR-067–FR-075  | Deterministic state machine with a seeded generator stored in the state, a view model shared by all players, events, saves validated against the bundle's structure hash.                                                               |
| Simulator                       | FR-076–FR-079  | Thousands of random playthroughs for balancing: unreachable paragraphs, ending distribution, death rate, roll probabilities.                                                                                                            |
| Bundle and PDF export           | FR-080–FR-092  | Self-contained JSON bundle with `contentHash` and `structureHash` (text-only fixes do not invalidate player saves); deterministic shuffled PDF with a numbering lock file, clickable links and Polish typography.                       |
| CLI and debug player            | FR-093–FR-112  | `validate`, `build bundle`, `build pdf`, `dev`, `simulate`, `format`, `rename`; JSON output and distinct exit codes for CI; a framework-free debug player with state editing and language switching.                                    |
| Quality, security, distribution | FR-113–FR-128  | A fixture per validation rule, a neutral 50+ paragraph demo game, property-based tests; strict input schemas, no code execution from content, sandboxed PDF rendering; the CLI ships as one checksummed file.                           |
| Process and AI                  | FR-129–FR-134  | `AGENTS.md`, skills and tool-independent guardrails; ADRs; contribution files.                                                                                                                                                          |

## Milestones

1. **Milestone 1:** format, configuration, parser, fast validation, runtime, view model, saves; a CI prototype of sandboxed PDF rendering.
2. **Milestone 2a:** stable view model, bundle export, game-over text, the two bundle hashes. Unblocks the game on the website.
3. **Milestone 2b:** shared libraries, debug player, simulator, state-space analysis.
4. **Milestone 3:** serializer, diff, format, rename, PDF export. Required by the studio.

The riskiest parts (state-space analysis, PDF) are scheduled so they never block the playable game on the website.

## Success metrics (selection)

| ID           | Metric                                                                                                               |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| M-001, M-002 | The validator catches 100% of the fixture cases with zero false alarms on the demo game.                             |
| M-003–M-005  | Build of one format under 10 s; fast validation of 500 paragraphs under 500 ms; 10,000 simulations under 30 s.       |
| M-006, M-007 | 90% coverage of the core; property-based tests for save round-trips, serializer round-trips and shuffling.           |
| M-010, M-012 | The first commercial game is written in this format and its PDF passes DriveThruRPG publishing without manual fixes. |
| M-013, M-016 | Runtime bundle size tracked in CI; no known high or critical vulnerabilities at release.                             |

## Out of scope for the MVP

Any UI or framework dependency inside the engine, a visual editor, print-ready PDF (bleed, CMYK), combat systems beyond stats and dice, a scripting language in content, save migrations, versioned libraries, and AI-generated content.
