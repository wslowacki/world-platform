# 0014. `AGENTS.md` and Agent Skills as the single source for AI agents

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.20 (FR-129–FR-132)](../../.ai/init/engine/engine-prd.md#320-proces-praca-z-ai-i-decyzje-architektoniczne), [docs/ai-workflow.md](../ai-workflow.md)

## Context

Two AI coding tools work in this repository: Claude Code and Google Antigravity. Each has its own configuration conventions. Copying rules into each tool's format would let them drift apart. The agents must follow the same workflow as a person and must never touch the private game content.

## Decision

- [`AGENTS.md`](../../AGENTS.md) (root and nested in projects) is the only place where agent rules are written. Antigravity reads it natively; Claude Code reads a one-line `CLAUDE.md` that imports it (`@AGENTS.md`).
- Repeatable procedures are skills in the open Agent Skills format in `.agents/skills/`; `.claude/skills` is a symlink to that directory.
- Enforcement does not rely on agents following instructions: git hooks, lint rules, CI and the ruleset on `main` apply to everyone. A Claude Code `PreToolUse` hook adds early, best-effort prevention of git misuse and is covered by tests in `tools/agent-hooks`.
- Skills are written together with the code they describe, so every skill has been exercised at least once.

## Alternatives considered

| Option                                                  | Why not                                                                          |
| ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Separate rules per tool (`CLAUDE.md`, `.agents/rules/`) | Duplicated content that drifts.                                                  |
| Generated per-tool files from one source                | A sync step and CI check for a problem that imports and a symlink already solve. |
| Rely on instructions only                               | Agents can misread or skip instructions; guarantees must come from checks.       |

## Consequences

- Adding another agent means adding a pointer, not a copy of the rules.
- The `.claude/skills` symlink needs symlink support on Windows clones.

## Revisit when

Claude Code reads `AGENTS.md` and `.agents/skills/` natively (drop the adapters), or a tool appears that supports neither convention.
