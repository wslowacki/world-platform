# How this repository is built with AI agents

The maintainer designs and decides; AI coding agents (Claude Code and Google Antigravity) implement under the same rules, checks and review as a human contributor. This document describes the setup and where the human stays in the loop. Day-to-day contribution rules are in [CONTRIBUTING.md](../CONTRIBUTING.md).

## From idea to merged change

```
.ai/init/*-prd.md  →  .ai/init/*-tech-stack.md  →  task (issue)  →  branch  →  PR  →  review  →  squash merge
   requirements          technical decisions         scope          agent       CI      maintainer
```

1. **Requirements.** Each product area has a PRD in [`.ai/init/`](../.ai/init/) (Polish) with numbered requirements (`FR-xxx`), user stories with acceptance criteria (`US-xxx`) and success metrics. PRDs are drafted with an agent and decided by the maintainer.
2. **Technical decisions.** A tech-stack document per area records chosen libraries, rejected alternatives and open risks. Cross-document reviews ([`przeglad-prd-zmiany.md`](../.ai/init/przeglad-prd-zmiany.md)) keep the areas consistent; every change to a planning document is logged in its change log section ("Rejestr zmian").
3. **Tasks.** Work is split into issues tied to milestones and requirement IDs, tracked on the [project board](https://github.com/users/wslowacki/projects/1). Each PR closes its issue (`Closes #N`).
4. **Implementation.** An agent works on a `<type>/<short-description>` branch, following [AGENTS.md](../AGENTS.md) and the skills in [`.agents/skills/`](../.agents/skills/).
5. **Verification.** Git hooks and CI run the checks listed under [Guardrails](#guardrails); the PR title is checked against Conventional Commits.
6. **Review and merge.** The maintainer reviews every PR (the [PR template](../.github/pull_request_template.md) has an "AI usage and verification" section) and merges it.

## Agent configuration

| File                                                    | Role                                                                                                      | Read by                                                                |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| [AGENTS.md](../AGENTS.md) (root and nested in projects) | Single source of rules: requirements map, commands, definition of done, boundaries, guardrails            | Antigravity natively; Claude Code through `CLAUDE.md`                  |
| `CLAUDE.md` (root and next to every nested `AGENTS.md`) | One line, `@AGENTS.md`, importing the shared rules                                                        | Claude Code                                                            |
| `.agents/skills/<name>/SKILL.md`                        | Repeatable procedures (new project, Nx generators, branch and PR) in the Agent Skills format              | Antigravity natively; Claude Code through the `.claude/skills` symlink |
| [`.claude/settings.json`](../.claude/settings.json)     | `PreToolUse` hook ([`guard-git.mjs`](../tools/agent-hooks/src/guard-git.mjs)) that stops git misuse early | Claude Code                                                            |

Rules live in one place. Tool-specific files only point to the shared ones, so adding another agent means adding a pointer, not a copy.

## Guardrails

The hard gates below apply to every change, whichever agent or person wrote it. Claude Code additionally gets an early-warning hook.

| Layer                         | What it enforces                                                                                                                                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent hook (Claude Code only) | Best-effort prevention: stops `git commit`/`merge`/`push` on `main`, pushes to `main`, and skipping or disabling git hooks before the command runs. Tested in `tools/agent-hooks`; it saves wasted work, the gates below are what enforce.                |
| Git hooks (Husky)             | `pre-commit`: no commits on `main`. `commit-msg`: Conventional Commits. `pre-push`: no pushes from `main`, branch naming, `nx affected -t lint typecheck test`.                                                                                           |
| Compiler and lint rules       | Project boundaries (`@nx/enforce-module-boundaries`); engine `runtime` and `compiler` free of Node APIs and DOM (per-entry tsconfigs and ESLint), `runtime` independent of `compiler` and `export`; design-system rules once `eslint-plugin-ds` has them. |
| CI                            | `format:check`, `sync:check`, `nx affected -t lint typecheck test build`; PR title (commitlint) and branch name.                                                                                                                                          |
| Ruleset on `main`             | Pull request required, required checks green, squash merge only, no force pushes or deletion.                                                                                                                                                             |

## Protecting creative content

The game setting (stories, lore, game text, illustrations) is written by humans only and lives in a separate private repository. Agents have no access to it: `AGENTS.md` forbids reading it, along with Studio data directories and `.env` files; the public repository contains only a neutral demo game, and tests and stories use neutral placeholder text. Agents write code, tests and tooling.

## What the maintainer verifies

- Requirements and technical decisions before implementation starts.
- Every PR: scope, architecture, tests that prove the behaviour, and the "AI usage and verification" section.
- New dependencies and anything that touches security, CI or repository settings.
- That conventions stay current: when a PR changes how work is done, the same PR updates `AGENTS.md`, the skills or this document (a checklist item in the PR template), so the agents learn from each change.
