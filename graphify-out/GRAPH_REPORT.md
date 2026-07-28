# Graph Report - .  (2026-07-28)

## Corpus Check
- Corpus is ~23,621 words - fits in a single context window. You may not need a graph.

## Summary
- 366 nodes · 395 edges · 27 communities (24 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.8)
- Token cost: 0 input · 225,051 output

## Community Hubs (Navigation)
- Frontend Dev Tooling & Lint Config
- Backend Dev Tooling & Test Config
- Project Guidelines & Architecture Rules
- Backend Jest Test Configuration
- Backend Runtime Dependencies
- graphify Ingest & Automation Docs
- Frontend TypeScript Config
- Backend App & Database Bootstrap
- Health Check Endpoint
- Backend TypeScript Config
- Frontend Package Dependencies & Scripts
- graphify Extraction Spec & Rules
- Product Requirements & Data Model Decisions
- Frontend Vite/Node TS Config
- Backend Build TS Config
- Frontend App Entry & Home Page
- Nest CLI Config
- Placeholder Icon Generator Script
- PWA Icon (192px)
- PWA Icon (512px)
- Project README

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 18 edges
2. `compilerOptions` - 16 edges
3. `graphify Skill Pipeline (/graphify)` - 13 edges
4. `scripts` - 11 edges
5. `LoggerService` - 10 edges
6. `Password Manager Architecture Design Spec` - 10 edges
7. `Backend Development Guidelines (backend/AGENTS.md)` - 9 edges
8. `jest` - 8 edges
9. `GetHealthService` - 8 edges
10. `scripts` - 7 edges

## Surprising Connections (you probably didn't know these)
- `SQS Delegator Pattern (QueueConsumerService -> QueueEventRegistry -> Delegators)` --semantically_similar_to--> `BackupQueue Interface Abstraction`  [INFERRED] [semantically similar]
  backend/AGENTS.md → docs/superpowers/specs/2026-07-28-password-manager-architecture-design.md
- `Root CLAUDE.md graphify Rules` --conceptually_related_to--> `graphify Directive (.claude/CLAUDE.md)`  [EXTRACTED]
  CLAUDE.md → .claude/CLAUDE.md
- `Password Manager Root CLAUDE.md` --references--> `Project-Wide Guidelines (AGENTS.md)`  [EXTRACTED]
  CLAUDE.md → AGENTS.md
- `Task 1: Backend NestJS Scaffold + Health Endpoint` --references--> `Backend Development Guidelines (backend/AGENTS.md)`  [EXTRACTED]
  docs/superpowers/plans/2026-07-28-project-setup.md → backend/AGENTS.md
- `Decision: Per-User KEK + Per-Member RSA DEK Wrapping` --conceptually_related_to--> `Auth via Middleware, Not Guards`  [EXTRACTED]
  docs/superpowers/specs/2026-07-28-password-manager-architecture-design.md → backend/AGENTS.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **graphify Skill Reference Documents Dispatched by SKILL.md** — _claude_skills_graphify_skill_graphify_pipeline, _claude_skills_graphify_references_github_and_merge_doc, _claude_skills_graphify_references_transcribe_doc, _claude_skills_graphify_references_extraction_spec_doc, _claude_skills_graphify_references_query_doc, _claude_skills_graphify_references_add_watch_doc, _claude_skills_graphify_references_hooks_doc, _claude_skills_graphify_references_update_doc, _claude_skills_graphify_references_exports_doc [EXTRACTED 1.00]
- **Per-User KEK / RSA Vault-Key-Wrap Key Management Scheme** — docs_superpowers_specs_2026_07_28_password_manager_architecture_design_per_user_kek_rsa_wrap, docs_superpowers_specs_2026_07_28_password_manager_architecture_design_vault_key_wrap_entity, docs_superpowers_specs_2026_07_28_password_manager_architecture_design_vault_entities, docs_superpowers_specs_2026_07_28_password_manager_architecture_design_server_side_encryption [EXTRACTED 0.95]
- **Root/Backend/Frontend AGENTS.md + CLAUDE.md Guideline Hierarchy** — agents_project_wide_guidelines, backend_agents_backend_guidelines, frontend_agents_frontend_guidelines, claude_password_manager_root, backend_claude_backend_root, frontend_claude_frontend_root [EXTRACTED 1.00]

## Communities (27 total, 3 thin omitted)

### Community 0 - "Frontend Dev Tooling & Lint Config"
Cohesion: 0.05
Nodes (43): autoprefixer, eslint-plugin-jsx-a11y, eslint-plugin-react-hooks, eslint-plugin-react-refresh, devDependencies, autoprefixer, eslint, eslint-config-prettier (+35 more)

### Community 1 - "Backend Dev Tooling & Test Config"
Cohesion: 0.05
Nodes (37): devDependencies, eslint, eslint-config-prettier, eslint-plugin-prettier, jest, @nestjs/cli, @nestjs/testing, prettier (+29 more)

### Community 2 - "Project Guidelines & Architecture Rules"
Cohesion: 0.08
Nodes (33): Feature-Based Architecture, No Cross-Feature Imports, Root graphify Usage Rules, No Comments by Default Policy, Project-Wide Guidelines (AGENTS.md), Auth via Middleware, Not Guards, Backend Development Guidelines (backend/AGENTS.md), backend/AGENTS.md Reference to Root graphify Rules, laasy-commons Shared Package (Cross-Microservice Reuse) (+25 more)

### Community 3 - "Backend Jest Test Configuration"
Cohesion: 0.07
Nodes (27): jest, collectCoverageFrom, coverageDirectory, moduleFileExtensions, rootDir, testEnvironment, testRegex, transform (+19 more)

### Community 4 - "Backend Runtime Dependencies"
Cohesion: 0.08
Nodes (25): dependencies, class-transformer, class-validator, dotenv, @nestjs/common, @nestjs/core, @nestjs/platform-express, @nestjs/typeorm (+17 more)

### Community 5 - "graphify Ingest & Automation Docs"
Cohesion: 0.09
Nodes (24): graphify Directive (.claude/CLAUDE.md), graphify add & --watch Reference, graphify add <url> (Ingest Into Corpus), graphify --watch (Auto-Rebuild on File Change), GitHub Clone & Cross-Repo Merge Reference, graphify merge-graphs CLI, graphify claude install (Native CLAUDE.md Integration), Commit Hook & CLAUDE.md Integration Reference (+16 more)

### Community 6 - "Frontend TypeScript Config"
Cohesion: 0.09
Nodes (22): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+14 more)

### Community 7 - "Backend App & Database Bootstrap"
Cohesion: 0.14
Nodes (12): AppModule, Module, ENV_PARAMS, AppDataSource, DatabaseModule, Module, HealthModule, Module (+4 more)

### Community 8 - "Health Check Endpoint"
Cohesion: 0.16
Nodes (8): GetHealthController, GetHealthResponse, GetHealthService, Injectable, LoggerService, Injectable, Controller, Get

### Community 9 - "Backend TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowSyntheticDefaultImports, baseUrl, declaration, emitDecoratorMetadata, experimentalDecorators, forceConsistentCasingInFileNames, incremental (+10 more)

### Community 10 - "Frontend Package Dependencies & Scripts"
Cohesion: 0.11
Nodes (18): dependencies, react, react-dom, react-router-dom, name, private, scripts, build (+10 more)

### Community 11 - "graphify Extraction Spec & Rules"
Cohesion: 0.12
Nodes (16): graphify Extra Exports & Benchmark Reference, graphify --mcp Stdio Server, Confidence Score Rubric (EXTRACTED/INFERRED/AMBIGUOUS), graphify Extraction Subagent Prompt Spec, Hyperedges Rule (3+ Co-Participating Nodes), Node ID Format Rule ({stem}_{entity}), semantically_similar_to Edge Rule, graph.json Shrink Guard (#479) (+8 more)

### Community 12 - "Product Requirements & Data Model Decisions"
Cohesion: 0.18
Nodes (12): Google Drive Backup/Restore Requirement, Incremental Build Instruction (Do Not Implement Everything Upfront), Password Manager Requirements Document, Secrets Requirement (Accounts, Cards, PAN, Notes, Custom Data), Templates Requirement (Built-in + Custom Fields), Vaults Requirement (Private/Shared), Alternative: EAV (Entity-Attribute-Value) Data Model (Rejected), Google Drive Backup Design (drive.appdata Scope, DriveBackupJob) (+4 more)

### Community 13 - "Frontend Vite/Node TS Config"
Cohesion: 0.20
Nodes (9): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, outDir, skipLibCheck, include (+1 more)

### Community 14 - "Backend Build TS Config"
Cohesion: 0.25
Nodes (7): exclude, extends, dist, node_modules, **/*spec.ts, test, ./tsconfig.json

### Community 15 - "Frontend App Entry & Home Page"
Cohesion: 0.43
Nodes (3): App(), HomePage(), rootElement

### Community 16 - "Nest CLI Config"
Cohesion: 0.33
Nodes (5): collection, compilerOptions, deleteOutDir, $schema, sourceRoot

### Community 17 - "Placeholder Icon Generator Script"
Cohesion: 0.60
Nodes (4): brandColor, chunk(), crc32(), generateSolidPng()

## Knowledge Gaps
- **170 isolated node(s):** `$schema`, `collection`, `sourceRoot`, `deleteOutDir`, `name` (+165 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `devDependencies` connect `Backend Dev Tooling & Test Config` to `Backend Jest Test Configuration`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Why does `graphify Skill Pipeline (/graphify)` connect `graphify Ingest & Automation Docs` to `graphify Extraction Spec & Rules`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `dependencies` connect `Backend Runtime Dependencies` to `Backend Jest Test Configuration`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `$schema`, `collection`, `sourceRoot` to the rest of the system?**
  _170 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Frontend Dev Tooling & Lint Config` be split into smaller, more focused modules?**
  _Cohesion score 0.046511627906976744 - nodes in this community are weakly interconnected._
- **Should `Backend Dev Tooling & Test Config` be split into smaller, more focused modules?**
  _Cohesion score 0.05405405405405406 - nodes in this community are weakly interconnected._
- **Should `Project Guidelines & Architecture Rules` be split into smaller, more focused modules?**
  _Cohesion score 0.07954545454545454 - nodes in this community are weakly interconnected._