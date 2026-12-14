# 0007. Raster-only illustrations in the MVP

- Status: Accepted
- Date: 2026-12-14
- Related: [engine PRD 3.6 (FR-041–FR-045a)](../../.ai/init/engine/engine-prd.md#36-ilustracje), [engine PRD 3.9 (FR-058)](../../.ai/init/engine/engine-prd.md#39-walidator)

## Context

Paragraphs can carry one illustration, rendered in the browser player, the studio and the PDF. Illustrations come from game content, which the engine treats as untrusted input. SVG is a document format that can carry scripts and external references, so accepting it safely requires sanitization in every renderer.

## Decision

The MVP accepts only raster formats for illustrations. Paths must be relative, stay inside the game or a declared library directory, have no protocol, and use an allowed extension; anything else is a validation error. SVG support, with sanitization, is deferred.

## Alternatives considered

| Option                          | Why not                                                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Allow SVG with sanitization now | Extra attack surface and a sanitizer to maintain in several renderers, for illustrations that are raster artwork anyway. |

## Consequences

- No script-capable content reaches the player, the studio or the PDF renderer through illustrations.
- Vector illustrations must be exported to a raster format by the author.

## Revisit when

Authors need vector illustrations (for example maps) and a sanitizer is chosen that works the same in the browser and in Node.
