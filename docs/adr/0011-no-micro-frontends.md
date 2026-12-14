# 0011. No micro-frontends

- Status: Accepted
- Date: 2026-12-14
- Related: [0002](0002-nx-monorepo-with-pnpm.md), [engine PRD 3.20 (FR-133)](../../.ai/init/engine/engine-prd.md#320-proces-praca-z-ai-i-decyzje-architektoniczne)

## Context

The platform has several user-facing applications: a public website (React, Next.js), a playable game player embedded in it, an authoring studio (Angular) and later a desktop app. Micro-frontends (Module Federation, import maps, web components as integration layer) are a common answer when independent teams ship parts of one UI on their own schedules.

## Decision

No micro-frontends. Each application is a separately built and deployed app in the monorepo; sharing happens at build time through packages (`tokens`, `ui`, `player`, `engine`) and versioned contracts. The studio and the website share design tokens, not runtime components.

## Alternatives considered

| Option                                       | Why not                                                                                                                                                               |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module Federation between website and studio | Different frameworks and audiences; runtime integration would add version negotiation, shared-dependency conflicts and a larger player bundle for no product benefit. |
| Web components as a shared UI layer          | Would duplicate the React design system for one Angular consumer that only needs the tokens.                                                                          |

## Consequences

- Simple builds and deployments; type-checked integration through packages in one repository.
- Applications cannot be updated independently at runtime; every change ships through a normal build.

## Revisit when

Several teams own different parts of one user-facing application and need independent deployment, or a third-party host must embed parts of the UI at runtime.
