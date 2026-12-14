# 0012. Studio state: NgRx Signal Store and RxJS

- Status: Accepted
- Date: 2026-12-14
- Related: [studio PRD 3.8 (FR-049–FR-054)](../../.ai/init/studio/studio-prd.md#38-autozapis-i-konflikty), [studio PRD 3.9 (FR-055–FR-062)](../../.ai/init/studio/studio-prd.md#39-walidacja-i-problemy), [studio tech stack 4.1](../../.ai/init/studio/studio-tech-stack.md#41-framework-i-stan), [4.7](../../.ai/init/studio/studio-tech-stack.md#47-autozapis-i-kolejka-offline), [4.8](../../.ai/init/studio/studio-tech-stack.md#48-klient-api-i-sse), [review B1](../../.ai/init/przeglad-prd-zmiany.md#b1-studio-bez-ngrx-i-rxjs-p2), [B2](../../.ai/init/przeglad-prd-zmiany.md#b2-signal-forms-i-angular-aria-p2), [B3](../../.ai/init/przeglad-prd-zmiany.md#b3-http-przez-openapi-fetch-zamiast-httpclient-p2)

## Context

The authoring studio (Angular) has one user, but its state changes from many concurrent sources: an autosave queue that must survive going offline and resolve conflicts, live validation in a Web Worker that must ignore stale results, background jobs reporting progress over Server-Sent Events, and edits from other browser tabs. An earlier draft kept everything in services with signals and rejected NgRx as unnecessary for a single user.

## Decision

- Domain state (project, paragraphs, autosave queue, background jobs, validation problems) lives in NgRx Signal Store; asynchronous effects use `rxMethod`.
- RxJS models the inherently stream-shaped problems:
  - autosave: `merge` of edit, visibility, page-hide and reconnect events, `debounceTime`, `concatMap` for ordered sends, retry with backoff, pause on a 409 conflict;
  - validation: `switchMap` to cancel stale Worker calls, `timeout`;
  - SSE events and search.
- These pipelines are covered by marble tests.
- Signals hold local component state; forms use Signal Forms; HTTP goes through `HttpClient` with interceptors (401, 409, contract checks in development).

## Alternatives considered

| Option                                          | Why not                                                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Services with signals only                      | Ordering, cancellation, retries and conflict handling would be hand-written and hard to test in isolation. |
| Classic NgRx Store (actions, reducers, effects) | More ceremony than Signal Store for the same separation of concerns.                                       |
| `openapi-fetch` instead of `HttpClient`         | Bypasses Angular's interceptors and `HttpTestingController`.                                               |

## Consequences

- Concurrency rules are explicit and testable with marble diagrams; the autosave guarantees in the PRD become test cases.
- One more dependency (`@ngrx/signals`) and RxJS knowledge required to work on the studio.

## Revisit when

Angular offers signal-native primitives for cancellation, ordering and retries that make the RxJS pipelines redundant.
