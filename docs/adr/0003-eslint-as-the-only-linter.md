# 0003. ESLint as the only linter

- Status: Accepted
- Date: 2026-12-14
- Related: [website PRD 3.5 (FR-026–FR-029)](../../.ai/init/website/website-prd.md#35-egzekwowanie-design-systemu), [website tech stack 5](../../.ai/init/website/website-tech-stack.md#5-lint-i-formatowanie), [review item A7](../../.ai/init/przeglad-prd-zmiany.md#a7-lint-eslint-czy-oxlint-p1-decyzja)

## Context

The planning documents disagreed: the engine stack assumed ESLint, the website and studio stacks proposed Oxlint for speed. The design system depends on custom lint rules (`no-raw-color`, `no-palette-token`, `no-hardcoded-ui-text`), and the Angular studio needs template linting. In December 2026 Oxlint's JavaScript plugin support was still alpha and did not cover Angular templates.

## Decision

ESLint (flat config) with `typescript-eslint`, the Nx plugin and, later, `angular-eslint` is the only linter and the only lint gate in CI. Design-system rules are written in the ESLint rule API in `packages/eslint-plugin-ds` and tested with `RuleTester`. Formatting belongs to Prettier.

## Alternatives considered

| Option             | Why not                                                                                      |
| ------------------ | -------------------------------------------------------------------------------------------- |
| Oxlint everywhere  | Plugin API in alpha; no Angular templates; custom rules would rest on an unstable base.      |
| Oxlint plus ESLint | Two configurations and two sets of overlapping rules to keep in sync for a small speed gain. |
| Biome              | No ecosystem for Nx boundaries, Angular or custom plugins.                                   |

## Consequences

- One configuration, stable rule API, and custom rules that behave the same for people and agents.
- Linting is slower than with Oxlint; `nx affected` and caching keep it acceptable.

## Revisit when

Oxlint's JavaScript plugins are stable and support Angular templates; it could then run as a fast first pass.
