# Password Manager — Architecture Design

Status: Approved
Date: 2026-07-28
Requirements: [knowledge_base/requirements.md](../../../knowledge_base/requirements.md)

## 1. Goal & scope

A personal password manager: secure storage of secrets (website accounts, credit cards, PAN cards, secure notes, custom data), organized into vaults that can be private or shared with other users, using built-in and custom templates, with search/organization, and Google Drive backup/restore. Web app + PWA, backend API, PostgreSQL database.

Scale target: small, self-hosted (a handful of users/families) — not a multi-tenant SaaS. Native mobile app is explicitly out of scope for now (PWA only).

## 2. Decisions locked in before design

These were resolved via clarifying questions and drive every downstream choice below:

- **Server-side encryption at rest**, not zero-knowledge/E2E. The master password authenticates the user; the *server* (not the browser) encrypts and decrypts secret data. Chosen for implementation simplicity over the strongest possible trust model — see §5 for how this trade-off is mitigated.
- **Small-scale, self-hosted** deployment target — single deployable unit, one Postgres instance, no premature autoscaling/multi-AZ/CDN complexity.
- **Automatic scheduled Google Drive backup**, with a manual "backup now"/"restore" trigger available too.
- **PWA only** for this phase — installable, mobile-friendly responsive web app; no React Native app planned yet.
- Follows the house conventions already established in `backend/AGENTS.md` and `frontend/AGENTS.md`: NestJS modular-monolith with strict feature boundaries and layer separation (transport/orchestration/data/integration/mapping), TypeORM, **JWT verified in middleware** (not guards) with `@CurrentUser()`/`@CurrentToken()`, Winston logging, class-validator DTOs with `whitelist`/`forbidNonWhitelisted`. Note: a few AGENTS.md items (e.g. the `laasy-commons` shared package, `@CustomApiResponse`) reference an unrelated internal package from a different project template and don't apply here — standard NestJS/Swagger equivalents are used instead.

## 3. High-level architecture

```
Browser (PWA: React + Vite + Workbox)
        │  HTTPS/JSON
        ▼
NestJS API (single process)
 ├─ auth              (login, session, JWT issue/refresh, KEK derivation)
 ├─ vaults            (CRUD, membership/roles)
 ├─ secrets           (CRUD, field encryption/decryption)
 ├─ templates         (built-in + custom, field schema)
 ├─ search            (metadata search across secrets)
 ├─ tags-folders
 ├─ audit-log         (shared-vault activity)
 ├─ backup            (Google Drive OAuth + scheduled export/import)
 ├─ db/               (entities, repositories, migrations)
 └─ shared/           (crypto service, logger, guards/middleware, validators)
        │
        ▼
PostgreSQL (primary store)      Redis (KEK session cache, rate-limit store, future job queue)
```

Single NestJS process, single Postgres database, single Redis instance. No microservices, no message broker in phase 1.

## 4. Alternative 1 — Overall system shape

**A. Single process, in-process scheduler (`@nestjs/schedule`)** — *chosen*
Everything, including the cron trigger for Drive backups, runs in one NestJS process.
- Pros: one deployable, one thing to operate/monitor, fastest to build, matches the small-scale/self-hosted target.
- Cons: a slow/failing backup job shares process resources with user-facing requests; retry/backoff for flaky Drive API calls has to be hand-rolled rather than provided by a queue.

**B. API process + background worker via job queue (BullMQ/Redis)**
API enqueues backup/export jobs; a separate worker process consumes them.
- Pros: retry/backoff/isolation for backup jobs for free; failures don't touch API latency; natural home for future async work.
- Cons: a second process and a queue dependency to run and monitor — real operational overhead this project's scale doesn't need yet.

**Decision: A now, structured to become B later.** Backup/export logic sits behind a `BackupQueue` interface in `shared/`. The current implementation executes jobs directly on a `@nestjs/schedule` cron tick; swapping in BullMQ later is a contained change behind that interface, not a rewrite.

## 5. Alternative 2 — Encryption & key management

**A. Single application-wide key**
One Key-Encryption-Key (KEK), from env/secrets-manager, wraps every vault's Data-Encryption-Key (DEK). Sharing is pure ACL.
- Pros: simplest possible; trivial sharing.
- Cons: one leaked KEK decrypts *every* vault for *every* user — blast radius is the entire database.

**B. Per-user KEK, DEKs wrapped per member via RSA keypairs** — *chosen*
Each user's master password derives a personal KEK (Argon2id, unique per-user salt), held only in memory (Redis, TTL-bound to the session) while logged in — never persisted to disk, never logged. Every vault (private or shared) has one Data-Encryption-Key (DEK); that DEK is wrapped once per member using **that member's RSA public key**, not a symmetric KEK. This avoids the problem a naive symmetric-only design runs into: wrapping a DEK for a new member with their personal KEK would require their KEK to be in memory, which only happens while *they* are logged in — so the owner couldn't share a vault with a family member who's currently offline. Wrapping with the recipient's public key instead removes that constraint entirely, because a public key is always available in the clear.
- Pros: private *and* shared vaults get real per-user-rooted protection — there is no single key anywhere in the system whose leak exposes more than one vault. Sharing with an offline family member works without falling back to a shared key. Removing a member is instant (delete their wrap row) since nothing ever left the server for a client to cache.
- Cons: more moving parts than a symmetric-only design — keypair generation/storage per user, RSA-OAEP wrap/unwrap in the crypto service, and a `VaultKeyWrap` table. Still entirely server-side (no client crypto, no offline-acceptance protocol), so it doesn't cross into zero-knowledge/E2E complexity (§2).

**Mechanics:**
- Signup: generate a random per-user salt (`kekSalt`) and derive the KEK from the master password + `kekSalt`. Also generate an RSA-2048 keypair: `publicKey` is stored in the clear on `User`; the private key is encrypted with the KEK (AES-256-GCM) and stored as `wrappedPrivateKey`. Store `masterPasswordHash` (Argon2id, login verification only) separately from the KEK derivation — different salts/parameters, so one is never reconstructible from the other.
- Vault creation: server generates a random 256-bit DEK and wraps it (RSA-OAEP) with the owner's public key, creating one `VaultKeyWrap(vaultId, userId, wrappedDek)` row. A private vault has exactly one such row.
- Sharing: the owner (online, KEK/private key live) unwraps the vault DEK using their own wrap row, then creates a new `VaultKeyWrap` row for the invitee, wrapped with **the invitee's public key**. No action or online presence is required from the invitee to grant access.
- Secret read/write: server unwraps the caller's `VaultKeyWrap` row for that vault (RSA-OAEP, using their in-memory private key) to get the DEK, then encrypts/decrypts the secret's sensitive field values with it (AES-256-GCM). Same code path for private and shared vaults — membership just determines which wrap row exists.
- Revoking access: delete the member's `VaultKeyWrap` row. Deferred hardening (not built now): rotating the DEK and re-wrapping for remaining members, to protect against a removed member having already exfiltrated the DEK during legitimate access.
- Master password change: re-derive the KEK from the new password and re-encrypt `wrappedPrivateKey` under it. The RSA keypair itself doesn't change, so no vault DEKs need re-wrapping.
- Session end / logout / auto-lock: KEK and decrypted private key are evicted from Redis immediately.

## 6. Alternative 3 — Secrets/templates data model

**A. JSONB** — *chosen*
`Template` defines its fields as a JSON schema (`{key, label, fieldType, isSensitive}[]`). `Secret` stores field values as an encrypted JSONB blob (sensitive fields) plus a few plaintext columns for search. Adding a template or a custom field is a data change, not a migration.

**B. EAV (entity-attribute-value)**
Normalized `secret_fields` table, one row per field. More "relationally correct" on paper, but since sensitive values are ciphertext regardless of schema, EAV buys normalization without buying queryability — you still can't `WHERE` on an encrypted value.

**Decision: A.**

## 7. Search & what stays in plaintext

Only plaintext metadata is searchable server-side: `title`, `username`, `websiteUrl`, `tags`, `folder`, `templateType` — indexed via Postgres `tsvector`/`pg_trgm`. Every field marked `isSensitive` on its template (passwords, card numbers, PAN numbers, note bodies, and any sensitive custom field) lives only inside the encrypted JSONB blob and is never indexed or searchable. Searching by password value was never a real requirement, and indexing it in plaintext would defeat the point of encrypting it.

## 8. Core entities

| Entity | Key fields | Notes |
|---|---|---|
| `User` | id, email, masterPasswordHash, kekSalt, argon2Params, publicKey, wrappedPrivateKey | Login + KEK derivation inputs kept separate from the RSA keypair used for vault-key wrapping |
| `Vault` | id, ownerId, name, isShared | `isShared` is now a query/UI convenience flag only — decoupled from key management |
| `VaultMember` | vaultId, userId, role (`owner`\|`editor`\|`viewer`), invitedAt | Pure ACL row; drives all authorization checks |
| `VaultKeyWrap` | vaultId, userId, wrappedDek, algorithm | One row per member with access; DEK wrapped with that member's RSA public key |
| `Template` | id, name, isBuiltIn, ownerId (nullable for built-ins), fieldsSchema (JSONB) | `fieldsSchema` = ordered `{key,label,fieldType,isSensitive}[]` |
| `Secret` | id, vaultId, templateId, title, username, websiteUrl, folderId, encryptedFields (JSONB), searchVector | Only non-sensitive metadata is plaintext |
| `Tag` / `SecretTag` | id/name; join table | Many-to-many |
| `Folder` | id, vaultId, name, parentFolderId | Nestable per vault |
| `AuditLogEntry` | id, vaultId, actorUserId, action, targetId, occurredAt | Written on shared-vault mutations only |
| `DriveBackupJob` | id, userId, status, triggeredBy (`schedule`\|`manual`), startedAt, completedAt, error | One row per backup/restore attempt |

## 9. Security measures

- Argon2id for both master-password verification and KEK derivation (memory-hard, GPU-resistant).
- AES-256-GCM for all field-level encryption and for wrapping each user's RSA private key — authenticated encryption, so tampering is detected, not just confidentiality.
- RSA-OAEP (2048-bit) for wrapping vault DEKs per member — OAEP padding is the standard, padding-oracle-resistant choice for RSA key wrapping.
- A user's decrypted RSA private key lives only in memory (Redis, TTL-bound to the session) alongside their KEK — never persisted, never logged.
- JWT access + refresh tokens, verified in middleware per existing convention; refresh rotation with revocation list in Redis.
- Auto-lock after configurable inactivity: evicts the in-memory KEK, forcing re-authentication to decrypt anything further.
- Rate limiting + lockout on login attempts (`nestjs-throttler` backed by Redis).
- Ownership/role re-checked server-side on every vault/secret operation (no IDOR) — never trust a client-supplied vault/secret ID without a membership check.
- No secrets, tokens, master passwords, or decrypted field values in logs (Winston, per convention).
- HTTPS enforced; HSTS, CSP, `X-Content-Type-Options: nosniff` on responses.
- Google Drive integration uses the narrow `drive.appdata` OAuth scope (app-created hidden folder only — never general Drive access); backup payload is itself the already-encrypted export, so Drive never sees plaintext either.

## 10. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Backend framework | NestJS 10, Node 22 | Matches existing AGENTS.md conventions |
| ORM/DB | TypeORM + PostgreSQL 16 | Migrations, relations, existing convention |
| Auth | JWT (access+refresh) via middleware, `argon2` | Convention + memory-hard hashing |
| Encryption | Node `crypto`, AES-256-GCM | Built-in, audited, no extra dependency |
| Cache/session/queue | Redis | KEK session cache, rate limiting, future job queue |
| Backup | `googleapis` (Drive v3) | Official Google client, `drive.appdata` scope |
| Validation | `class-validator` / `class-transformer` | Existing convention |
| Frontend framework | React 18 + Vite + TypeScript | Fast dev loop, first-class PWA plugin support |
| Server state | TanStack Query | Caching/retry for API calls, matches "services own fetching" convention |
| Local/UI state | Zustand | Minimal, matches "keep state local" convention |
| Forms/validation | react-hook-form + zod | Type-safe, minimal boilerplate |
| Styling | Tailwind CSS | Fast responsive/mobile-first + dark mode via class strategy |
| PWA | `vite-plugin-pwa` (Workbox) | Service worker, offline cache, installable manifest |

## 11. Phased delivery (incremental)

Per the requirements doc's own instruction not to build everything upfront:

1. Auth + personal vault + secret CRUD (built-in "website account" template only; KEK derivation, RSA keypair generation, and per-member DEK wrapping for private vaults).
2. Templates: built-in set + custom templates/custom fields.
3. Search, folders, tags.
4. Vault sharing + roles + audit log (additional `VaultKeyWrap` row per invited member, wrapped with their public key).
5. Google Drive backup/restore (scheduled + manual).
6. PWA polish + enhancements (password generator, strength meter, clipboard auto-clear, auto-lock, dark mode, import/export).

Each phase gets its own implementation plan via the writing-plans skill rather than planning the whole system in one pass.

## 12. Explicitly out of scope for now

- Zero-knowledge/E2E encryption (ruled out in favor of server-side encryption — §2, §5).
- Native mobile app (PWA only).
- Multi-tenant SaaS concerns: autoscaling, multi-region, CDN, per-tenant isolation.
- DEK rotation + re-wrap on member removal from a shared vault (hardening item noted in §5, deferred until needed).
- RSA keypair rotation independent of a master-password change (not needed yet — rotating only matters if a private key itself is suspected compromised).
- Background job queue (BullMQ) — deferred behind the `BackupQueue` interface until actually needed.
