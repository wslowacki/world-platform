---
name: branch-and-pr
description: Branch, commit, push and open pull requests in this repo. Use when asked to start work on a change, commit, push, or prepare a PR title or description.
---

# Branch and PR

Work starts from an issue on the [Platform board](https://github.com/users/wslowacki/projects/1); its milestone, labels and acceptance criteria define the scope. Ask the owner for the issue number if it is not given.

## Branch

Start from an up-to-date `main`:

```sh
git switch main && git pull --ff-only
git switch -c <type>/<short-description>
```

`<type>` is one of `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`, `test`, `build`, `ci`, `revert`; the description is lowercase kebab-case (`feat/dice-module`). One branch carries one logical change.

## Commit

- Conventional Commits: `<type>(<optional scope>): <imperative summary>`, header under 72 characters. Scopes are project names without the prefix: `engine`, `cli`, `ui`, `tokens`.
- The body explains why, and lists requirement IDs (`FR-xxx`, `US-xxx`) the change implements.
- Run the checks from "Commands" in `AGENTS.md` before committing; the hooks run them again.
- Commit only when the owner asked for it.

## Pull request

- The title is the squash commit on `main`, so it follows the same Conventional Commits format; CI (`pr-title.yml`) rejects anything else.
- `Closes #<issue>` under "What and why" links the PR to its issue and closes it on merge.
- Fill every section of `.github/pull_request_template.md`. In "AI usage and verification", state what the agent did and what was verified, and how (commands run, manual checks).
- The owner reviews and merges. Leave merging, approving and changing repository settings to the owner.
