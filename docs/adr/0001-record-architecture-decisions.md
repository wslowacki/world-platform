# 0001. Record architecture decisions

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.20 (FR-133)](../../.ai/init/engine/engine-prd.md#320-proces-praca-z-ai-i-decyzje-architektoniczne)

## Context

Requirements and technology choices for this project were worked out in Polish planning documents (`.ai/init/`): one PRD and one tech-stack document per product area. Those documents mix decisions with requirements, rejected options and open questions, and they are long. People reading the code, and AI agents working on it, need a short, stable answer to "why is it built this way?".

## Decision

Each significant architectural decision gets an Architecture Decision Record in `docs/adr/`, in English, using [`template.md`](template.md): context, decision, alternatives, consequences, and the signal that should reopen it. Records are numbered and never rewritten after acceptance; a changed decision gets a new record that supersedes the old one. The planning documents remain the source of the requirements an ADR refers to.

## Alternatives considered

| Option                                          | Why not                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| Keep decisions only in the tech-stack documents | Polish, long, and mixed with requirements; hard to link from code review.       |
| Wiki or external tool                           | Drifts away from the code and is invisible to agents working in the repository. |

## Consequences

- Reviewers and agents can cite a decision by number.
- Every new technology choice of consequence comes with an ADR in the same PR.

## Revisit when

The number of records makes the index hard to scan; then group them by area.
