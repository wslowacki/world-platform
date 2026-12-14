# apps/cli

The `world` CLI: authoring tool and CI entry point for the `content` repository. Requirements: `.ai/init/engine/engine-prd.md` (sections 3.14–3.19).

- The CLI owns everything the engine leaves to callers: file system access, the `dev` server and the PDF theme taken from `packages/tokens`.
- File access stays inside the game directory and declared library directories; paths are normalised and symlinks or `..` that leave them are errors (FR-123).
- Commands support `--format json` output that matches the engine's report schemas; diagnostics go to stderr.
- It ships as a single bundled `world.mjs` in GitHub Releases, so every runtime dependency must bundle with esbuild; Playwright is loaded dynamically for `build pdf` only.
