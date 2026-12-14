# @platform/agent-hooks

Hooks for AI coding agents. `src/guard-git.mjs` is a Claude Code `PreToolUse` hook (see `.claude/settings.json`) that blocks committing, merging or pushing on `main`, pushing to `main`, and skipping git hooks. It is a best-effort, fast feedback layer; the ruleset on `main` and required CI are the hard gate.

The file runs directly with Node (no build step). Tests: `pnpm nx test @platform/agent-hooks`.
