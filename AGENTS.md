# AGENTS.md

Monorepo `platform` for writing and publishing gamebooks: a TypeScript game engine with a CLI, a React design system and world website (Next.js), and later an Angular authoring studio with a NestJS API.

## Requirements first

Requirements live in `.ai/init/` (Polish). Before changing an area, read its PRD and tech stack:

| Area                                                                   | Documents                                                  |
| ---------------------------------------------------------------------- | ---------------------------------------------------------- |
| `packages/engine`, `apps/cli`                                          | `.ai/init/engine/engine-prd.md`, `engine-tech-stack.md`    |
| `packages/tokens`, `packages/ui`, `packages/eslint-plugin-ds`, website | `.ai/init/website/website-prd.md`, `website-tech-stack.md` |
| studio, API                                                            | `.ai/init/studio/studio-prd.md`, `studio-tech-stack.md`    |

Requirement IDs (`FR-xxx`, `US-xxx`) go into commit bodies and PR descriptions when a change implements them. Scope and milestones: `.ai/init/mvp.md`.

## Commands

Run every task through Nx with pnpm: `pnpm nx <target> <project>`, `pnpm nx affected -t <targets>`. List projects and their inferred targets with `pnpm nx show projects` and `pnpm nx show project <name>`.

A change is **done** when these pass:

```sh
pnpm nx format:write
pnpm nx sync
pnpm nx affected -t lint typecheck test build --base=origin/main
```

The `pre-push` hook runs lint, typecheck and test for affected projects; CI runs all of the above.

## Git workflow

- Work on a branch named `<type>/<short-description>` (types: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`), created from an up-to-date `main`.
- Commit messages and PR titles follow Conventional Commits; PRs are squash-merged, so the PR title becomes the commit on `main`.
- The owner reviews and merges every PR. Commit, push or open a PR only when asked; the `branch-and-pr` skill covers the details.
- `main` accepts changes only through PRs with green CI (ruleset). Git hooks enforce branch names and commit format locally; keep them active.

## Architecture rules

- Each project has a `scope:*` tag in `package.json` (`nx.tags`); allowed dependencies are declared in `depConstraints` in `eslint.config.mjs`. A new project needs both.
- `packages/engine` depends on nothing else in the repo. Callers pass inputs in (for example the PDF theme from `packages/tokens`).
- The engine has three entry points with different runtimes: `runtime` and `compiler` run in browsers and Web Workers (no Node APIs, no DOM), `export` is Node-only. Details in `packages/engine/AGENTS.md`.

## Decisions

Architecture decisions are recorded in [`docs/adr/`](docs/adr/README.md). Read the relevant ADR before changing a technology or a boundary it covers. A change that introduces or reverses a significant decision adds a new ADR from `docs/adr/template.md` in the same PR.

## Dependencies

- Every new dependency needs a reason in the PR description; prefer the platform or an existing dependency.
- Versions are pinned exactly (`savePrefix: ''`). pnpm rejects releases younger than a day; pick the previous version instead of adding an exception.
- Packages that run install scripts need the owner's approval in `allowBuilds` (`pnpm-workspace.yaml`).
- TypeScript stays on 6.x and Storybook on 10.x until Nx, typescript-eslint and Angular support the next major.
- After adding, changing or removing a dependency or tool, update local notes per `.localdocs/README.md` if that directory exists.

## Content and data

Hard guardrails, with no exceptions:

- The private `content` repository and any local copy of it are off limits: no reading, no writing.
- Game text, lore, characters, translations of setting content, and images come from humans only. Write code, tests and neutral fixtures; use neutral placeholder text in demos, stories and tests.
- Studio data directories, backups and `.env` files are off limits.

## Language

Code, comments, commit messages, PRs, `docs/`, READMEs, `AGENTS.md` and skills are in English. Planning documents in `.ai/` are in Polish.

## Skills

Shared skills live in `.agents/skills/` (`.claude/skills` points to the same directory):

- `new-project`: adding an app or package to the monorepo.
- `nx-generate`: running any Nx generator.
- `branch-and-pr`: branching, committing, pushing and opening a PR.
