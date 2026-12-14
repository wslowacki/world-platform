<!-- Title: Conventional Commits, e.g. "feat(engine): add dice module". It becomes the squash commit on main. -->

## What and why

<!-- What changes and why. Link requirement IDs from .ai/init/ (FR-xxx, US-xxx) and issues. -->

## How to verify

<!-- Commands, screenshots, or manual steps. -->

## AI usage and verification

<!-- Which parts an AI agent wrote or changed, and how the result was verified (tests, review, manual checks). Write "None" if no agent was involved. -->

## Checklist

- [ ] `pnpm nx affected -t lint typecheck test build` passes
- [ ] New dependencies are justified above
- [ ] Significant decisions have an ADR in `docs/adr/`
- [ ] Docs, `AGENTS.md` or skills updated if conventions changed
