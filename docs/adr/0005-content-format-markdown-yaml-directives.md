# 0005. Content format: Markdown with YAML front matter and language directives

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.1 (FR-001–FR-013)](../../.ai/init/engine/engine-prd.md#31-model-gry-i-format-treści), [engine tech stack 3](../../.ai/init/engine/engine-tech-stack.md#3-format-treści)

## Context

Authors write games as plain files (one paragraph per file) and through the studio, which serializes its database back to the same files. The format must be readable in a text editor, diff well, report errors with file, line and column, round-trip losslessly (`parse(serialize(m)) = m`), never execute code, and hold several languages per paragraph without duplicating game logic.

## Decision

- Structure (ID, choices, conditions, effects) lives in YAML 1.2 front matter parsed with `yaml`, which gives exact positions and canonical output. Conditions and effects are a closed, declarative structure validated by zod, not an expression language.
- Prose is a restricted Markdown subset parsed with remark; everything outside the subset is a validation error.
- Each language is a container directive `:::pl … :::`; short texts such as choice labels are `{ pl, en }` maps in front matter.
- Game configuration is YAML as well, never TypeScript or JavaScript.

## Alternatives considered

| Option                 | Why not                                                                                       |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| Configuration in TS/JS | Executing content as code; the studio could not serialize it.                                 |
| Custom DSL             | Parser, editor support and documentation to build and maintain; authors learn a new language. |
| JSON                   | Poor for prose and hand editing; no comments.                                                 |
| One file per language  | Game logic duplicated per language, so translations drift.                                    |

## Consequences

- Standard tools (any editor, git diff) work on content; the validator reports precise locations.
- YAML pitfalls are handled explicitly: YAML 1.2 (no `no` → `false`), string IDs enforced by schema, alias limits against expansion attacks.
- Text and line directives (`:name`) are rejected with a helpful message so prose like "Note:this" never disappears silently.

## Revisit when

Authors need structures the declarative conditions cannot express; that would mean a new engine module and format version, not scripts in content.
