# packages/engine

Gamebook engine. Requirements: `.ai/init/engine/engine-prd.md`; stack decisions: `.ai/init/engine/engine-tech-stack.md`.

## Entry points

| Entry point                 | Source          | Runs in                       | tsconfig                                         |
| --------------------------- | --------------- | ----------------------------- | ------------------------------------------------ |
| `@platform/engine/runtime`  | `src/runtime/`  | browser, Electron, Web Worker | `tsconfig.runtime.json` (no DOM, no Node types)  |
| `@platform/engine/compiler` | `src/compiler/` | browser, Web Worker, Node     | `tsconfig.compiler.json` (no DOM, no Node types) |
| `@platform/engine/export`   | `src/export/`   | Node only                     | `tsconfig.export.json`                           |

- `runtime` imports nothing from `compiler` or `export`; `compiler` imports nothing from `export`. ESLint (`eslint.config.mjs`) and the per-entry tsconfigs enforce this.
- The engine works on an in-memory game model. File and database access belong to callers (`apps/cli`, `apps/api`): `parse({ path: text }) → model`, `serialize(model) → { path: text }`.
- A new entry point needs a `tsconfig.<name>.json`, a reference in `tsconfig.lib.json` and an `exports` entry in `package.json`.

## Invariants

- Runtime randomness comes only from the engine's seeded generator; `Math.random` and `Date` stay out of `runtime`.
- Every external input (content files, saves, bundles) is validated with a strict zod schema before use; unknown keys are errors.
- Content never executes as code.
- Every validator rule code has a fixture with the expected report and a documented fix (FR-113, FR-117a).

## PDF rendering

- `src/export/pdf/render-pdf.ts` prints HTML with Playwright's Chromium. Import Playwright only through the dynamic `import()` in that file, so every other command works without it (FR-128).
- The Chromium sandbox stays on (`chromiumSandbox: true`). Keep `--no-sandbox` out of the code and CI; if the sandbox fails to start, stop and report it to the owner, who decides any workaround (FR-124).
- Tests that need Chromium are named `*.pdf.spec.ts` and run only in `pnpm nx run @platform/engine:test-pdf` and the `pdf-sandbox` workflow. Install the browser once with `pnpm exec playwright install chromium --only-shell`.
