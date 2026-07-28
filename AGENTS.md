# Project-wide guidelines

These instructions apply across the whole repo (`frontend/` and `backend/`). Stack-specific rules live in [frontend/AGENTS.md](frontend/AGENTS.md) and [backend/AGENTS.md](backend/AGENTS.md) — read whichever one matches what you're touching *in addition to* this file.

# Always follow these instructions

- **Production-first**: correctness, maintainability, and performance take priority over speed of writing code or brevity. (Frontend additionally weighs accessibility; backend additionally weighs reliability, security, observability — see the stack-specific files.)
- Prefer simple, explicit, and highly readable code over brevity; prioritize clarity over cleverness even if it takes more lines. No speculative abstractions or flexibility nobody asked for.
- **TypeScript by default**: strongly type all inputs/outputs — props, hook contracts, service/DTO I/O, repository contracts. Avoid `any` (use `unknown` + narrowing).
- **No `as unknown as <T>` on our own types** — it hides shape mismatches. Fix the underlying type instead: widen, narrow, add missing fields, or change the consumer's contract. Exception: third-party SDK boundaries.

- **Feature-based architecture with strict boundaries**:
  - Organize code by feature. Each feature owns its cohesive files (UI/logic on frontend; transport/orchestration/data on backend). Keep cohesion strict: if files change together, they live together.
  - **Strict rule: NO cross-feature imports.** A feature may import only its own files plus the appropriate `shared/`.
  - Promote reusable code to the correct shared boundary: top-level `shared/` for cross-feature (frontend) / cross-module (backend) reuse; a narrower `shared/` scoped to one feature/module when reuse doesn't extend further. Never "quick copy" code across features — refactor to the correct shared location instead.

- **No comments by default**:
  - Code must be self-explanatory via naming and structure.
  - Only add a comment when it communicates a non-obvious constraint, invariant, or reasoning that naming can't express.

- **DRY + refactor policy**:
  - Avoid duplication. If similar logic already exists, refactor it into a reusable, well-named unit placed at the correct shared boundary rather than copying it.

- **Single Responsibility Principle (SRP)**:
  - Every unit (component, hook, service, util, class) must have one clear reason to change.
  - If a unit grows in scope, split it into smaller cohesive units.

- **Security**:
  - Treat all external/user input as untrusted; validate it at the boundary before it reaches business logic.

- **Testing**:
  - Test observable behavior/output, not internal implementation. A test must keep passing through any refactor that preserves behavior.
  - Never assert on mocks, internal structure, or always-true checks — every test must genuinely exercise the changed code path.

- **Naming convention**:
  - Use clear, domain-aligned naming that reflects business terminology consistently; avoid vague names.
  - Files and folders: kebab-case (e.g. `search-result.tsx`, `create-order.service.ts`).
  - Functions/methods: camelCase verbs (e.g. `fetchBookings`, `mapApiToUi`).
  - Booleans: `isX`/`hasX`/`canX`/`shouldX` prefix (e.g. `isOpen`, `hasError`, `canEdit`).

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
