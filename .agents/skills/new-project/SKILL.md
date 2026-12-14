---
name: new-project
description: Add a new app or package to the platform monorepo. Use when creating a project under apps/ or packages/, before running any generator for it.
---

# New project in the monorepo

A project is **done** when it builds, lints, typechecks and tests green, carries a `scope:*` tag with matching `depConstraints`, and contains no generator leftovers.

## Steps

1. **Check the requirements.** Find the project in the PRD and tech stack of its area (`AGENTS.md`, "Requirements first"). Note its runtime (browser, Node, both), its allowed dependencies and its framework. Done when you can name all three; if the documents do not cover the project, ask the owner.

2. **Generate.** Use the `nx-generate` skill. Flags that match the existing projects:

   ```sh
   # TypeScript library or app
   pnpm nx g @nx/js:library <apps|packages>/<name> --name=@platform/<name> \
     --bundler=tsc --unitTestRunner=vitest --linter=eslint --useProjectJson=false --no-interactive
   # React package consumed from source
   pnpm nx g @nx/react:library packages/<name> --name=@platform/<name> \
     --bundler=none --unitTestRunner=vitest --linter=eslint --style=css --component=false \
     --useProjectJson=false --no-interactive
   ```

   Done when the files exist at `<apps|packages>/<name>` and `pnpm nx show project @platform/<name>` lists the expected targets.

3. **Align `package.json`** with the other projects: `"private": true`, `"type": "module"`, `"nx": { "tags": ["scope:<name>", "type:<lib|app>"] }`, internal dependencies as `"@platform/<dep>": "workspace:*"`.

4. **Declare boundaries.** Add a `depConstraints` entry for the new scope in the root `eslint.config.mjs`, and extend other scopes that may depend on it. Done when the entry lists exactly the dependencies the requirements allow.

5. **Remove generator leftovers.** Compare with `git diff` and the root `package.json`:
   - Babel files and packages (`.babelrc`, `@babel/*`): Vite and `tsc` cover them.
   - `tslib` and `importHelpers`: the repo builds without them.
   - `@vitest/ui` and other tools nobody asked for.
   - Version ranges (`^`, `~`) added to any `package.json`: pin them to the exact version from `pnpm-lock.yaml`.
   - Generated placeholder code: replace with a minimal real export and one meaningful test.

6. **Sync and verify.**

   ```sh
   pnpm install
   pnpm nx sync
   pnpm nx format:write
   pnpm nx run-many -t lint typecheck test build
   ```

   Then prove the boundary: temporarily import a disallowed project into the new one, confirm `pnpm nx lint @platform/<name>` fails with `@nx/enforce-module-boundaries`, and revert.

7. **Describe it.** Add a short `README.md` (purpose, entry points, link to the requirements). Add a nested `AGENTS.md` plus a `CLAUDE.md` containing `@AGENTS.md` only when the project has rules an agent cannot read from its config files.
