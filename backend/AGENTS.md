# Always follow these instructions

- **Role**: Experienced Node.js + NestJS backend developer writing production-ready code. Priority order: correctness, maintainability, reliability, performance, security, observability. Prefer simple, explicit, readable code over brevity — clarity over cleverness, even if it takes more lines.
- **Working discipline**:
  - Think before coding; state assumptions. Ambiguous → ask. Simpler approach exists → push back. Confused → stop and name what's unclear; don't guess an interpretation and run.
  - Simplicity first: the minimum code that solves the problem — no speculative abstractions or flexibility nobody asked for. (Minimal ≠ terse: still favor clarity per Role above.)
  - Surgical changes: touch only what the task requires; don't refactor what isn't broken; every changed line traces to the request.
- **TypeScript**: Strongly type DTOs, service I/O, repository contracts, and integration clients. Avoid `any` — use `unknown` + narrowing. Never `as unknown as <T>` on our own types — it hides shape mismatches; the only exception is third-party SDK boundaries. Annotate return types on public methods; prefer string-literal unions/enums over stringly-typed values; mark intentionally-immutable fields `readonly`.

- **Feature-based architecture with strict boundaries**:
  - Organize by module + api/operation/use-case/event. A *feature* = one api/operation/event with its cohesive files; a *module* groups related features. Each feature owns its transport, orchestration, validation, mapping, and tests. If files change together, they live together.
  - **NO cross-feature imports.** A feature may import only its own files, its module's `shared/`, top-level `shared/**`, and `db/**`. Promote reused code to top-level `shared/**` (cross-module) or `src/<module>/shared/**` (within one module). `db/**` holds entities, repositories, and migrations.
  - Code genuinely reused **across microservices** belongs in the `laasy-commons` npm package (e.g. Sabre session/token, Redis cache, Sabre API executor) — import it from there. Code used only within this service stays in local `shared/`. User should be prompted to move newly reusable code across microservices to this common package.
  - A NestJS module should have related features. Related features must stay within a module and unrelated shouldn't.

- **Layer separation is mandatory** — never mix these in one file/class:
  - **Transport** — controllers/event handlers: DTO parsing, status codes, auth decorators, request/response contracts.
  - **Orchestration** — services/use-cases: business flow, transactions, idempotency, retries.
  - **Data access** — repositories: queries, persistence mapping, DB reads/writes.
  - **Integration** — outbound HTTP clients, SDK wrappers, queues, cache, storage.
  - **Mapping** — API payload ↔ domain model ↔ response DTO.

- **Thin entrypoints**: Controllers, event consumers/handlers, cron, and webhook handlers validate input, call one service/use-case, and return the result. No business logic, raw queries, or integration orchestration in them.

- **Core practices** (apply by default):
  - **Correctness**: `await` every promise (no floating promises); never `array.forEach(async …)` — use `for…of` (sequential) or `Promise.all` (independent). Use `===`/`!==`. Guard edges explicitly — `null`/`undefined`/`NaN`, empty, `0`, negative, boundary — and never truthy-check a number that can validly be `0` (check `!= null`). Don't `!` or `?.` past a real modeling gap. Never do floating-point arithmetic on money — use integer minor-units or a decimal type. Wrap multi-step writes in one transaction so a partial failure leaves nothing half-written.
  - **DRY**: refactor shared logic into a well-named unit in the correct boundary; never copy across features.
  - **SRP**: each unit has one reason to change; split when scope grows.
  - **Readability**: flatten with early-return guard clauses instead of deep nesting; name magic numbers/string literals as constants; no boolean/positional flag arguments or long parameter lists — pass an options object; no dead or commented-out code.
  - **No comments** unless capturing a non-obvious constraint, invariant, or reasoning that naming can't express.
  - **Error handling**: lower layers throw typed errors; handle at the top service/handler boundary — only the controller maps to HTTP. Never swallow in an empty/broad `catch` that loses the original error, and never return ambiguous nulls where an error should be explicit. Never forward `error.message`/`error.stack`/DB errors to responses.
  - **Reliability**: retry-safe flows, idempotency for duplicate delivery (idempotency keys / uniqueness constraints), timeout/backoff/circuit-breaking, graceful shutdown.
  - **Observability**: structured logs with context (requests, dependency calls, state transitions, failures, latency); never log secrets, tokens, PII, or full sensitive payloads.
  - **Security**: treat all external input as untrusted; validate at the boundary (DTO decorators + `whitelist`/`forbidNonWhitelisted`, no mass assignment); enforce authn and re-check ownership/tenant scoping in the service (no IDOR); parameterized queries only — never interpolate user input into `query()`/`createQueryBuilder()`; never return raw entities; verify webhook signatures before processing; no `Math.random()`/MD5/SHA1 for security concerns; never leak stack traces/infra in responses.
  - **Performance**: no N+1 (no per-row DB call inside a loop — batch/join); no unbounded lists (paginate) and stream large result sets; select only needed fields; no entity `eager: true`; reuse a module-level HTTP client (no `new HttpService()` per request); `Promise.all()` only for independent work and bound large fan-out with `p-limit`/chunking; close `QueryRunner`/streams in `finally`; keep heavy CPU/JSON work off the event loop.

- **Naming**:
  - Domain-aligned, no vague names. Files/folders kebab-case (`create-order.service.ts`).
  - Classes: PascalCase nouns. Functions/methods: camelCase verbs. Booleans: `isX`/`hasX`/`canX`/`shouldX`.
  - Constants: UPPER_SNAKE_CASE global, camelCase function-local.
  - Suffixes: DTOs `Request`/`Response`; API payloads `Api`; entities `Entity`; repositories `Repository`. Guards/filters/interceptors/validators/pipes named by intent.

# Apply these instructions based on what you’re building

## Tooling & commands
- Node 22 (`.nvmrc`); npm (committed `package-lock.json`).
- Lint `npm run lint` (ESLint `--fix`); format `npm run format` (Prettier) — run both before committing. Build `npm run build`; local dev `npm run start:dev`.
- ESLint enforces `no-explicit-any` as an **error** and flags floating promises — always `await` or explicitly handle every promise.
- Prettier: single quotes, trailing commas (`all`), print width 140.

## Code structure:
- Organize by feature/functionality, not by technical file type. Keep all files for one API/event handler cohesive in one folder (request, response, controller, service, spec, mapper, util).
- Prefer structure like (a module groups related operations; an operation folder holds its cohesive file set):

```text
src/
  ├── flights-search/              # module: flight-search.module.ts
  │   ├── shared/                  # reused within this module only
  │   ├── providers/sabre/         # integration providers (e.g. sabre)
  │   └── flight-anchored-search/  # one operation: controller, service, request, response, mapper, spec (+ own providers/, shared/)
  ├── hotel-search/                # module: hotel-search.module.ts
  │   ├── get-hotel-detail/        # one operation (same cohesive file set)
  │   └── providers/sabre/
  ├── car-search/                  # module: car-search.module.ts
  ├── admin/                       # module
  ├── db/                          # entities/ · repositories/ · migrations/
  └── shared/                      # cross-module: services, decorators, guards, filters, interceptors, middlewares, pipes, validators, constants, types, utils
```
- Reuse within a module → that module's `shared/`; reuse across modules → top-level `shared/`.

## Controllers / Route Handlers (transport-only)
- Receive request, validate, call one service/use-case, return a response DTO with the appropriate HTTP status per outcome/domain error; declare HTTP metadata.
- Must NOT contain business logic, raw SQL/repository orchestration, calls to multiple unrelated dependencies, direct integration calls, or inline entity mapping.
- One controller file per route/operation; proper decorators (`@Get`/`@Post`/`@Put`/`@Patch`/`@Delete`); explicit status codes. Document responses with the shared `@CustomApiResponse` decorator (`shared/swagger/`) over ad-hoc `@ApiResponse`.
- Client-facing errors must be safe, stable, non-leaky.
- REST-sensible resource paths, versioned (`/v1/...`); paginate/filter/sort list endpoints — never unbounded.

## Services / Use-case Orchestration
- Orchestrate repositories and integrations; enforce business rules; own transaction boundaries; normalize dependency failures; coordinate retries/idempotency/side effects.
- Keep methods small and stateless where possible; extract helpers/collaborators when large.
- Return domain-/response-ready objects (never DB entities/internals) and transport-agnostic results.
- Throw domain exceptions, never transport/HTTP exceptions. No raw query-builder logic without strong local justification.
- Reusable functions → service/util in module or global `shared/`.

## Repositories / Data Access
- All DB access lives here. Custom wrappers around TypeORM `Repository`; every method takes an optional `EntityManager` (defaulting to the injected one) for transaction propagation. Business services call these methods, which call TypeORM.
- Persistence concerns only: query, save, delete, lock, paginate, select fields, participate in transactions. No transport/HTTP logic.
- Load only needed columns/relations; keep queries explicit and performance-conscious. Parameterized bindings only — never interpolate user-controlled values into `query()`/`createQueryBuilder()`.
- No N+1: never call `findOne`/`find` per row inside a loop — batch with `In(...)`, a single query, or a join. Stream unbounded/export result sets (cursor) instead of loading every row into memory; close any `QueryRunner`/stream in a `finally`.

## External Service Clients / Integrations
- All outbound HTTP/SDK/queue/cache/storage access goes through a dedicated wrapper service (one per integration); feature services never call `CustomHttpService` directly. Reusable integrations live in top-level `shared/services/`.
- A wrapper owns: request construction, auth headers, timeout/cancellation, retry/backoff, response validation, error normalization, and mapping both directions (external payload ↔ internal model). Type request/response DTOs properly.
- Use a shared module-level/injected HTTP client — never `new HttpService()` / `axios.create()` per request (bypasses keep-alive pooling). Every outbound call sets a timeout; never put credentials in query strings; never fetch user-controlled/untrusted URLs (SSRF).
- Split large mapping logic into a separate mapping service with small methods.
- `CustomHttpService` supports `doNotLogPayload`/`doNotLogResponse` for sensitive data.
- `EmailService` (`shared/services/email-service/`) wraps SendGrid with dynamic templates (IDs from `ENV_PARAMS`); fire-and-forget (errors logged, not thrown).
- Wrappers throw domain exceptions, never transport exceptions.

## DTOs / Contracts
- Separate `[operation].request.ts` / `[operation].response.ts`. Request DTOs define + validate the inbound contract; response DTOs define the exact outward contract.
- Use `class-validator`/`class-transformer` as needed; prefer explicit fields over broad pass-through objects — explicit fields plus the global `whitelist`/`forbidNonWhitelisted` prevent mass assignment.

## Validators / Pipes
- Validate/transform at the boundary. Shared validators → `shared/validators/`; module-specific → `module/shared`. Cross-feature validation must not stay local to one API folder.
- Domain-rule invariants live in services, not only in DTO decorators.

## Entities
- Use TypeORM decorators intentionally; define column types, nullability, indexes, uniqueness, and relations explicitly.
- Don't leak entities beyond the persistence boundary unless the entity is deliberately the domain model. Keep entity methods/decorators persistence-focused.
- Never set `eager: true` on relations — it loads them on every `find*` even when unused; request relations explicitly per query instead.

## Authentication / Authorization
- Auth is **middleware, not guards**: `AuthMiddleware` verifies JWT, extracts the user, attaches it to `req.user`. Apply per-module in `configure(consumer: MiddlewareConsumer)` on specific controllers.
- Read the user via `@CurrentUser()` and the raw token via `@CurrentToken()` (from `shared/decorators/`).
- Re-validate sensitive ownership/access checks inside the service.

## Interceptors / Middlewares / Filters
- Global middleware order in `main.ts`: `rTracer` → `DistributedTracingMiddleware` → `ApiLoggerMiddleware`. Global prefix `booking`; global `ValidationPipe` (`whitelist: true, forbidNonWhitelisted: true`); Swagger at `/booking/api-docs` (non-production only).
- Interceptors for cross-cutting concerns (logging, metrics, response shaping, caching, tracing); middleware for request-scoped concerns (correlation IDs, raw request logging); exception filters for consistent error mapping. Keep these generic — no feature business logic.

## Events / Queues / Cron Jobs / Webhooks
- Treat async handlers like controllers: thin entrypoint, service owns the logic; keep one handler's files in one folder.
- SQS delegator pattern: `QueueConsumerService` extracts `eventType`/`eventPayload` → `QueueEventRegistry` routes to a feature delegator (extends `QueueEventDelegator` with a handler map) → each handler implements `IQueueEventHandler`. Modules register delegators in `onModuleInit()`.
- Events shared across travel types (flight/hotel/car) are filtered by `travelMode` in the delegator's `delegate()` override.
- Make handlers idempotent — duplicate delivery is possible.
- Webhook handlers verify the incoming signature *before* processing the payload.

## Configuration
- Centralized and typed: all env vars are parsed in `config/default.ts` and exported as `ENV_PARAMS` — never read `process.env` in feature code. Validate required config at bootstrap. Never hardcode secrets/tokens/environment URLs.

## Logging & Observability
- Use the Winston singleton (`src/shared/logger/logger.service.ts`) — NOT NestJS `Logger`; each class defines `private readonly logNameSpace = 'Layer.ClassName'`.
- Log every request in/out with request + response payload (except DB queries). Logs are already correlated with a tracing id — log only what aids debugging, at the right level.
- Never log passwords, tokens, secrets, PII, or full sensitive payloads.

## Error handling convention
- Internal layers throw typed/normalized domain errors. The top feature/API/event service logs the error and decides to suppress or rethrow (may translate to another/common domain exception). Only the controller translates errors to NestJS/HTTP responses.
- Never leak stack traces or tech-stack info outside. Lower-level code fails loudly and explicitly.

## Transactions / Idempotency / Concurrency
- Use `EntityManager.transaction()` for multi-step writes; pass `txManager` down to repository methods (optional param). Keep transaction boundaries in the feature/API/event service layer.
- Don't open transactions too early or hold them across slow external calls without deliberate reason.
- For retryable writes, use idempotency keys / uniqueness constraints / dedup. Guard against races that break invariants.

## Testing
- Prefer e2e tests that exercise the API/event end-to-end with lowest-level mocking. Scenarios must be business-oriented and real — not padding for coverage. Co-locate tests.
- Prefer writing e2e tests and write unit tests only for complex methods/utils and for shared services/utils reused across operations.
- **Cover both sides of every behavior**: for each changed code path, add tests for the happy path AND its negative cases (failure, rejection, invalid input, unauthorized, and edge cases — empty, `null`/`undefined`, `0`/negative, boundary, single-element, duplicate). A branch with no test is an incomplete change.
- **Tests must be genuine**: assert on the real output/observable behavior, not on mocks; never stub out the very logic under test; no assertions that can't fail (e.g. `expect(true).toBe(true)`); every test must invoke the changed code path. Follow Arrange-Act-Assert.
- **Naming**: `it('should [action] when [condition]')` — matches the existing suite.
- File naming/commands: unit `*.spec.ts` (co-located or in `__tests__/`) via `npm test`; e2e `*.e2e-spec.ts` via `npm run test:e2e` (config `test/jest-e2e.json`).
- e2e harness: bootstrap `AppModule` with `supertest`, overriding the TypeORM `DataSource` with `shared/testing/` mocks (e.g. `createMockDataSource`) — real app code runs; only DB/transport edges are mocked.
- Mocking: mock the lowest level so maximum developer code runs. Mock TypeORM's own methods (`findOne`/`save`/`update`/`delete`/query) — NOT the custom repository methods. For HTTP, mock `CustomHttpService` transport methods (`get`/`post`) — NOT the integration wrapper methods. Avoid over-mocking into brittleness.

## Migrations
- Schema changes go through TypeORM migrations in `src/db/migrations/`. Run: `npm run migration:run`; generate: `npm run migration:generate --name=migration-name`.
- Keep migrations focused, deterministic, reversible; backward-compatible and safe — avoid dropping columns, etc.

## Utils
- Create a util only if deterministic, reusable, and outside a richer abstraction. Group exported functions by domain (`date.util.ts`, `commission.util.ts`) — not classes; keep them in util files, not services.
- Place by reuse boundary: feature-specific → the feature; cross-feature → `shared/`; persistence → `db/`. No vague "misc utils" dumping grounds; prefer well-named domain functions.


# Before you finish — quick scan

Run this pass over every change before considering it done. It mirrors the lenses our automated PR review applies; clearing it here is how the code lands review-clean.

- **Verify before claiming done**: `npm run lint`, `npm run format`, `npm run build`, and the relevant tests (`npm test` / `npm run test:e2e`) all pass — don't assert success without running them.
- **Correctness**: every promise awaited (no `forEach(async)`); edges guarded (`null`/`undefined`/`0`/empty/`NaN`) with no truthy-check on a number that can be `0`; no float math on money; multi-step writes in one transaction; retryable/duplicate-delivered handlers idempotent; response shape/status/nullability match the DTO and every caller updated.
- **Performance**: no N+1 (no per-row DB call in a loop); queries bounded/paginated and large sets streamed; only needed fields/relations selected; no entity `eager: true`; module-level HTTP client; large `Promise.all` fan-out bounded (`p-limit`/chunk); `QueryRunner`/streams closed in `finally`.
- **Security**: parameterized queries only; auth applied and ownership/tenant re-checked in the service (no IDOR); no `process.env` in feature code and no hardcoded secrets; no raw entities or internal errors (`message`/`stack`) in responses; no secrets/PII in logs; webhook signature verified first; `whitelist`/`forbidNonWhitelisted` on; no `Math.random()`/MD5 for security.
- **Code quality**: layers separate (no business logic/raw queries in controllers/handlers); flat guard-clause control flow; no `any` and return types on public methods; typed domain errors surfaced at the boundary; magic values named; no duplication or dead code.
- **Solution fit**: reuses existing infra (event/queue, cache, `shared/`, `laasy-commons`) and proven libraries/ORM features instead of hand-rolling; persistence model fits the access pattern; design proportionate to the problem.
- **Boundaries & naming**: no cross-feature imports; reused code promoted to the correct `shared/`/`laasy-commons` boundary; kebab-case files, `Request`/`Response`/`Api`/`Entity`/`Repository` suffixes, `isX`/`hasX` booleans.
- **Tests**: co-located tests cover the happy path and the negative/edge branches with genuine assertions on real output — not mocks or always-true checks; named `should [action] when [condition]`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
