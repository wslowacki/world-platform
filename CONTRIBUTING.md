# Contributing

This repository is developed by one maintainer working with AI coding agents. The same rules apply to people and agents; agents read them from [`AGENTS.md`](AGENTS.md).

## Setup

```sh
nvm use                # Node version from .nvmrc
corepack enable pnpm   # pnpm version from package.json
pnpm install           # also installs the git hooks
```

Requirements: macOS or Linux (on Windows run `git config core.symlinks true` before cloning, because `.claude/skills` is a symlink to `.agents/skills`), and `node` on `PATH` for non-interactive shells, which the Claude Code hook uses.

## Workflow

1. Pick an issue from the [project board](https://github.com/users/wslowacki/projects/1); work is planned as issues in milestones, with labels `area:*` and `type:*`.
2. Branch from an up-to-date `main` as `<type>/<short-description>`, for example `feat/dice-module`. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`. Renovate opens its own `renovate/*` branches.
3. Commit with [Conventional Commits](https://www.conventionalcommits.org/): `feat(engine): add dice module`.
4. Before pushing, make sure these pass (the `pre-push` hook runs lint, typecheck and test; CI runs all of them):

   ```sh
   pnpm nx format:write
   pnpm nx sync
   pnpm nx affected -t lint typecheck test build --base=origin/main
   ```

5. Open a pull request with a Conventional Commits title and the template filled in, including `Closes #<issue>`. PRs are squash-merged, so the title becomes the commit on `main`.

## What is enforced where

| Rule                             | Locally                                             | On GitHub                                       |
| -------------------------------- | --------------------------------------------------- | ----------------------------------------------- |
| No direct work on `main`         | `pre-commit` and `pre-push` hooks, Claude Code hook | Ruleset: pull request required, no force pushes |
| Branch names                     | `pre-push` hook                                     | `PR title` workflow                             |
| Conventional Commits             | `commit-msg` hook (commitlint)                      | `PR title` workflow (required check)            |
| Lint, types, tests               | `pre-push` hook (`nx affected`)                     | `CI` workflow (required check)                  |
| Build, formatting, tsconfig sync | —                                                   | `CI` workflow (required check)                  |

## Architecture and decisions

- Requirements and technical decisions: [`.ai/init/`](.ai/init/) (Polish); English summary of the engine requirements: [`docs/engine-prd-summary.md`](docs/engine-prd-summary.md).
- Architecture decisions: [`docs/adr/`](docs/adr/README.md).
- Project boundaries: `scope:*` tags and `depConstraints` in [`eslint.config.mjs`](eslint.config.mjs).
- How AI agents are used in this repository: [`docs/ai-workflow.md`](docs/ai-workflow.md).

## Dependencies

Every new dependency needs a reason in the PR description. Versions are pinned exactly; Renovate proposes updates.
