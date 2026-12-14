# World Platform

A platform for writing, validating and publishing gamebooks in one fictional setting: one source of content becomes a digital PDF for sale and a game playable in the browser.

- **Game engine** (TypeScript): content format, validator with state-space analysis, deterministic runtime, simulator, game bundle and PDF export, CLI.
- **World website** (React, Next.js): design system, lexicon, short stories and a playable game, accessible and fast on phones.
- **Authoring studio** (Angular, NestJS): graph view, live validation, autosave with offline queue, test play and publishing.

> **Status:** early development. The monorepo, tooling, CI and AI-agent setup are in place; the engine (milestone 1) and the design system are being built next. Scope and milestones: [`.ai/init/mvp.md`](.ai/init/mvp.md) (Polish).

## Repository layout

| Project                                          | Path                                                     | What it is                                                       | Status   |
| ------------------------------------------------ | -------------------------------------------------------- | ---------------------------------------------------------------- | -------- |
| `@platform/engine`                               | [`packages/engine`](packages/engine)                     | Game engine with `runtime`, `compiler` and `export` entry points | scaffold |
| `@platform/cli`                                  | [`apps/cli`](apps/cli)                                   | `world` CLI for authors and the content repository's CI          | scaffold |
| `@platform/tokens`                               | [`packages/tokens`](packages/tokens)                     | Framework-independent design tokens                              | scaffold |
| `@platform/ui`                                   | [`packages/ui`](packages/ui)                             | React components of the design system                            | scaffold |
| `@platform/eslint-plugin-ds`                     | [`packages/eslint-plugin-ds`](packages/eslint-plugin-ds) | Lint rules that enforce the design system                        | scaffold |
| `@platform/agent-hooks`                          | [`tools/agent-hooks`](tools/agent-hooks)                 | Guard hook for AI coding agents                                  | done     |
| player, website, Storybook, studio, API, desktop | —                                                        | See the PRDs in [`.ai/init/`](.ai/init/)                         | planned  |

```mermaid
flowchart LR
  subgraph engine["packages/engine"]
    runtime["runtime"]
    compiler["compiler"]
    export["export (Node)"]
  end
  tokens["packages/tokens"]
  cli["apps/cli"] --> compiler & export
  cli --> tokens
  player["packages/player (planned)"] --> runtime
  web["apps/web (planned)"] --> player & compiler & export
  ui["packages/ui"] --> tokens
  web --> ui
  studio["apps/studio (planned)"] --> compiler & runtime & tokens
  api["apps/api (planned)"] --> compiler & export & tokens
```

The engine depends on nothing else in the repository; every arrow above is enforced by lint rules ([ADR 0004](docs/adr/0004-engine-entry-points-and-boundaries.md)).

## Getting started

Requirements: Node 26 (see `.nvmrc`) and pnpm through corepack.

```sh
nvm use
corepack enable pnpm
pnpm install                 # installs dependencies and git hooks
pnpm nx show projects        # list projects
pnpm nx run-many -t lint typecheck test build
pnpm nx graph                # explore the project graph
```

Contribution workflow, branch naming and checks: [CONTRIBUTING.md](CONTRIBUTING.md).

## Engineering highlights

- **Architecture as code:** project boundaries are lint rules, and browser-bound engine code compiles without DOM or Node types ([ADR 0004](docs/adr/0004-engine-entry-points-and-boundaries.md)).
- **Deterministic engine** (in progress): a seeded generator stored in the game state makes saves, tests, simulations and PDF numbering reproducible ([ADR 0008](docs/adr/0008-own-seeded-random-number-generator.md)).
- **Validator without false alarms** (planned, engine milestone 2b): state-space errors are reported only with a witness path replayed in the real runtime.
- **Supply-chain hygiene:** install scripts only for allow-listed packages, minimum release age, exact versions, actions pinned to commit SHAs, Renovate with grouped updates.
- **Static-first website** (planned): strict per-page CSP, no cookies, Lighthouse 95+ as a CI gate ([ADR 0009](docs/adr/0009-website-static-first.md), [ADR 0010](docs/adr/0010-hosting-on-cloudflare.md)).

All decisions: [Architecture Decision Records](docs/adr/README.md).

## How this repo is built with AI agents

The maintainer writes and decides the requirements and architecture; AI coding agents (Claude Code and Google Antigravity) implement under the same rules, checks and review as a person.

- **Requirements first.** Every area has a PRD with numbered requirements and acceptance criteria, and a tech-stack document with alternatives and risks, in [`.ai/init/`](.ai/init/) (Polish). For an English example, see the [engine PRD summary](docs/engine-prd-summary.md).
- **One set of rules for every agent.** [`AGENTS.md`](AGENTS.md) plus skills in the open Agent Skills format; tool-specific files only point to them ([ADR 0014](docs/adr/0014-agents-md-as-single-source-for-ai-agents.md)).
- **Guardrails that do not depend on the agent.** Git hooks, lint rules, CI and a protected `main`; a tested hook stops agents from misusing git early.
- **Human review.** Every PR is reviewed and merged by the maintainer; the PR template asks what the agent did and how it was verified.
- **Creative content stays human.** Game text, lore and illustrations are written by people and kept in a private repository agents cannot access.

Details: [docs/ai-workflow.md](docs/ai-workflow.md).

## License

Code: [MIT](LICENSE). The game setting and commercial game content are not part of this repository; the demo game will carry its own license.
