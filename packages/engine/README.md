# @platform/engine

Gamebook engine. Three entry points with different runtime constraints:

| Entry point                 | Contents                                 | Runs in                                              |
| --------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| `@platform/engine/runtime`  | State machine, view model, save and load | Browser, Electron, Web Worker (no DOM, no Node APIs) |
| `@platform/engine/compiler` | Parser, serializer, validator, diff      | Browser, Web Worker, Node (no Node APIs)             |
| `@platform/engine/export`   | Game bundle and PDF export               | Node.js only                                         |

The engine does not depend on any other package in this repository.

Requirements: `.ai/init/engine/engine-prd.md`. Stack: `.ai/init/engine/engine-tech-stack.md`.
