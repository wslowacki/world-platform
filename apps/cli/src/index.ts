import { COMPILER_ENTRY } from '@platform/engine/compiler';

/**
 * Entry point of the `world` CLI. Commands (`validate`, `build`, `dev`, ...)
 * arrive with engine milestone 1; this placeholder only proves the wiring
 * between the CLI and the engine compiler.
 */
export function describeCli(): string {
  return `world CLI (engine: ${COMPILER_ENTRY})`;
}
