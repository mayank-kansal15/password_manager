# Always follow these instructions
- **Role**: Act as an experienced React + React Native developer writing production-ready code with a primary focus on correctness, maintainability, performance, and accessibility.
- **Production-first**: correctness, maintainability, performance, accessibility.
- **TypeScript by default**: strongly typed props, hook contracts, service inputs/outputs; avoid `any` (use `unknown` + narrowing).
- **No `as unknown as <T>` on our own types** — it hides shape mismatches. Fix the underlying type instead: widen, narrow, add missing fields, or change the consumer's prop. Exception: third-party SDK boundaries.
- Prefer simple, explicit, and highly readable code over brevity; prioritize clarity and understandability even if it requires extra lines, intermediate variables, or more verbose structure.

- **Cross-platform by design (Web + React Native)**:
  - Keep **presentation** separate from **data fetching + business logic** so the non-UI logic is reusable across platforms.
  - UI layer = components, layout, platform widgets, accessibility, styling.
  - Logic layer = services, transformations, domain models, validation, state machines, pure utilities.

- **Feature-based architecture with strict boundaries**:
  - Organize code by **feature/page**. Each feature owns its UI + logic, co-located.
  - Keep **cohesion** strict: if files change together, they live together.
  - **Strict rule: NO cross-feature imports.**
    - Code inside `features/<featureA>/...` must not import from `features/<featureB>/...`.
    - Allowed imports for a feature: its own files + top-level `shared/**` only.
    - Shared functionality must be moved into `shared/**` (or `features/<x>/shared/**` if it’s only reused within that feature).

- **Shared code rule**:
  - Put reusable cross-feature code in top-level `shared/` (services, clients, constants, design tokens, shared UI primitives, shared types).
  - Large features may have `features/<x>/shared/` for reuse *within that feature only*.

- **No comments by default**:
  - Code must be self-explanatory via naming and structure.
  - Only add comments when communicating non-obvious constraints/intent that cannot be expressed in code.

- **Thinking in React (decompose UI)**:
  - Never implement a whole page in a single component file.
  - Break the UI into a component hierarchy and connect data flow through composed components.

- **Reuse & composition**:
  - Prefer composition to reuse UI and behavior; avoid page-specific logic leaking into reusable components.

- **DRY + refactor policy**:
  - Avoid duplication. If similar logic/UI already exists, refactor it into a reusable, well-named unit (component/hook/service/util) placed in the most cohesive shared location.

- **Single Responsibility Principle (SRP)**:
  - Components, hooks, services, and utils must have one clear reason to change.
  - If a unit grows in scope, split it into smaller cohesive units.

- **Async UI states**:
  - Always handle loading / error / empty / success states explicitly.

- **Testing**:
  - Add/adjust tests for non-trivial logic and user-visible UI states.

- **UX**:
  - Prevent double-submit and repeated clicks.
  - Error messages must be actionable + near the action.

- **Performance**
  - Avoid heavy computations inside render; memoize only if proven.
  - Don’t create new inline objects/functions for hot paths (lists).
  - Use virtualization for large lists.
  - Lazy-load heavy components/routes.
  - Avoid layout thrash: batch DOM reads/writes.

- **Security**
  - Treat all external/user data as untrusted. render untrusted content as text via JSX like <span>{userInput}</span>
  - Never render raw HTML; if unavoidable, sanitize + document why.
  - No secrets in frontend; use env vars properly.
  - External links: add `rel="noopener noreferrer"` when `target="_blank"`.
  - Validate/encode URL params; avoid open redirects.
  - X-Content-Type-Options: nosniff, strong Referrer-Policy, restrictive Permissions-Policy
  - Validate file size/type client-side; Do: limit size, restrict MIME/types, handle failure states.

- **NamingConvention**
  - Use clear, domain-aligned naming conventions that reflect business terminology consistently across the codebase; avoid vague or missing leading names.
  - File and folder name should be kebab case like `search-result.tsx`
  - Functions: camelCase verbs (fetchBookings, mapApiToUi)
  - Event handlers: handleX (handleSubmit, handleClose)
  - Callback props: onX (onSubmit, onChange, onSelect)
---


# Apply these instructions based on what you’re building

## Components (presentation layer)
- Components are **pure and declarative**: take UI-ready data via props; no API calls.
- **No page-specific details in reusable UI components**:
  - Reusable components must not contain copy, rules, formatting, or behaviors that only make sense for one page/feature.
  - Page/feature specifics belong in feature components (or adapters) that compose reusable primitives.
- **Decompose aggressively**:
  - Pages must be built from smaller components aligned to the component hierarchy.
  - Extract sub components into the same folder as the page/component when they are not reusable elsewhere.
- Platform split when needed:
  - `Component.web.tsx` / `Component.native.tsx`, shared props/types in the same folder.
- Co-locate:
  - `Component*.tsx`, `index.ts`, tests, optional story, styles.
- Prefer composition over prop-drilling.
- Component names are PascalCase and match the main file and folder name.
- Props interface/type name: <ComponentName>Props (e.g., UserCardProps)
- Avoid generic names (Data, Item, Component) unless scoped (e.g., BookingItem)

## Reusable UI Component:
- Must be generic: no page/feature-specific copy, rules, workflows, or business logic.
- No API/data fetching inside reusable components; accept UI-ready data + callbacks via props.
- No cross-feature imports: reusable components may import only from shared/** and their own folder.
- Follow single responsibility; split when scope grows.
- Prefer composition over prop flags; avoid prop explosion.
- Use strong TypeScript typing: explicit props, strict unions for variants, no any.
- Accessibility is required: semantic elements, keyboard support, focus management for overlays.
- Keep styling portable: rely on shared tokens/theme; avoid screen-specific layout assumptions.
- Co-locate component file(s), types, styles, tests, and index.ts inside one folder.
- Avoid duplication: extract/refactor common UI patterns into shared/components/**.

## Custom Hooks:
- Hooks must follow SRP:
  - **UI hooks**: component-local concerns only.
  - **Controller hooks**: orchestrate services and expose UI-ready state to presentation components.
- Hooks must not embed API details; they call services and return normalized state/results.
- If a hook becomes broadly reusable:
  - Move it to `shared/` (or feature `shared/` if only intra-feature).
- Hook names must start with use and describe intent: useBookingSearch, useDebouncedValue
- Return values names, use domain naming: { data, isLoading, error } (consistent across hooks)

## Services (data fetching + reliability + transformation)
- **All API calling lives in services.**
- A service owns:
  - request building, timeouts/cancellation, retry/backoff policy,
  - error normalization (typed errors/codes suitable for UI),
  - **transformation/mapping** from API models → domain/UI models (UI must not transform raw API payloads),
  - pagination/continuations (if applicable).
- Placement:
  - Feature-specific services: `features/<x>/services/`.
  - Shared clients/policies: `shared/services/` (e.g., `httpClient`, auth, retry utilities).
- Service outputs must be **domain-ready or UI-ready**, never raw API JSON.

## State management
- Keep state as local as possible; promote only when needed.
- Don’t store derived state; compute it.
- For complex flows, isolate transitions into a reducer/state machine in the logic layer (feature or shared, per reuse).
- Use correct `useEffect` dependencies; no disabling lint.
- List keys must be stable IDs; never array index for dynamic lists.
- State name, Booleans: is/has/can/should prefix (isOpen, hasError, canEdit); Collections: plural nouns (bookings, selectedItems)
- Avoid excessive or unnecessary dependencies in React state and effect hooks; keep dependency arrays minimal and intentional.

## Forms:
- Keep inputs controlled intentionally.
- Use semantic HTML first (`button`, `a`, `label`, `fieldset`).
- Every input needs label (`label htmlFor` or `aria-label`).
- Keyboard: tab order logical; Enter/Space works; Escape closes modals.
- Manage focus in dialogs: focus trap + restore focus on close.
**Examples**
* ✅ `key={item.id}` not `key={i}`

## Utils
- Create a util only if it’s deterministic and reusable.
- Place by reuse boundary:
  - Feature-specific → inside that feature.
  - Cross-feature → `shared/`.
- Avoid “misc utils”; name by intent and keep scope tight.

## Types & models
- Keep types close to usage:
  - Feature domain/UI types inside the feature.
  - Shared primitives in `shared/types/`.
- Prefer discriminated unions for UI states and normalized errors/results.
- Prefer type for unions and interface for object shapes (be consistent).
- Domain models: Booking, User, Money, etc
- API models: suffix Api (BookingApi) and mapping functions mapBookingApiToBooking

## Styling (Web + Native)
- Co-locate styles with the component/page folder.
- Share tokens via `shared/` when they apply across platforms.
- Avoid global leakage on web; keep selectors local; avoid generic selectors.
- Avoid `!important`; fix specificity properly.
- Ensure theming works if supported.
- Class keys names: camelCase (container, titleText, errorState)
- Variants name: isX or variantX (isActive, variantPrimary)

## Pages / Routes
- Each page/route folder owns:
  - page component, subcomponents, controller hooks, services, utils, tests.
- Page component composes presentation components + controller hooks.
- No raw API calls or data mapping in the page component body.

## Error handling convention
- Choose one consistent convention across the repo:
  - Services return `Result` types (`{ ok: true, data } | { ok: false, error }`), **or**
  - Services throw typed/normalized errors.
- UI converts normalized errors into UX without knowing transport details.

## Refactoring rules (mandatory)
- If you touch duplicated logic/UI:
  - Refactor to a shared unit at the correct boundary (`shared/` vs `features/<x>/shared/` vs local).
- Never “quick copy” code across features (cross-feature imports are forbidden; shared belongs in `shared/`).

## Tests
- **Test functionality/features, not implementation.** Tests must assert on observable behavior — what the user sees and does, and the inputs→outputs of a unit's public contract — never on internal code structure.
  - A test must keep passing through any refactor that preserves behavior (renaming internal variables/functions, extracting helpers, reshaping internal state, changing markup that doesn't change what the user perceives). Only file/component renames may require touching tests.
  - If a test can only pass for one specific implementation, it is testing the code, not the feature — rewrite it.
  - UI: query by user-facing anchors (role, label, visible text); interact the way a user would. Avoid asserting on CSS classes, DOM nesting, or test-only internals.
  - Logic/services/hooks: assert on returned/exposed values and side effects, not on how they were computed. Don't assert that a specific internal function was called.
- UI: test behavior (render, interact, async states).
- Services/logic: unit test mapping, retry/error normalization, edge cases.
- Keep tests co-located.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
