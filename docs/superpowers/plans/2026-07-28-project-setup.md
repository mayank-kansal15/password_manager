# Project Setup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a working, empty-but-real backend (NestJS + PostgreSQL) and frontend (React + Vite PWA) skeleton that both build, lint, and pass a smoke test — no feature logic yet. This is task 1 of the phase-1 delivery plan from [docs/superpowers/specs/2026-07-28-password-manager-architecture-design.md](../specs/2026-07-28-password-manager-architecture-design.md).

**Architecture:** Two independent npm packages, `backend/` and `frontend/`, each scaffolded by hand (not via `nest new`/`create-vite`, since both directories already contain `AGENTS.md`/`CLAUDE.md` and those CLIs expect empty targets). Backend gets one real reference feature (`health`) built exactly to the layered/feature-folder convention in `backend/AGENTS.md`, so it doubles as a template for phase-1 work. Frontend gets a router-based app shell plus PWA wiring (manifest, service worker, installable icons).

**Tech Stack:** Node 22, NestJS 10, TypeORM 0.3 + PostgreSQL, Winston, class-validator/class-transformer, Jest + Supertest (backend). React 18, Vite 5, TypeScript 5, react-router-dom 6, Tailwind CSS 3, vite-plugin-pwa, Vitest + React Testing Library (frontend).

## Global Constraints

- Node 22 on both packages (`.nvmrc` = `22`), npm as the package manager.
- TypeScript `strict: true`; ESLint `@typescript-eslint/no-explicit-any` and `no-floating-promises` as errors — every promise must be awaited or explicitly `.catch()`-handled.
- Prettier: `singleQuote: true`, `trailingComma: "all"`, `printWidth: 140` — applied to both packages for consistency (only the backend value is spec-mandated in `backend/AGENTS.md`; the frontend mirrors it since no frontend-specific value is specified).
- File/folder naming: kebab-case (e.g. `get-health.controller.ts`, `home-page.tsx`).
- Backend: feature-based folders (`src/<module>/<operation>/` holding controller/service/DTO/spec together), strict layer separation (transport/orchestration/data), no cross-feature imports, JWT verified in **middleware** (not guards) — not needed until the auth feature, but the convention is recorded here since later plans depend on it. `synchronize: false` always — schema changes go through TypeORM migrations only.
- Frontend: presentation components take UI-ready props only; no API calls inside components; services own data fetching (none needed yet — no API calls exist in this plan).
- **Environment substitution from the spec:** the spec calls for PostgreSQL 16; this machine has PostgreSQL 15.18 installed via Homebrew and no Docker. Using 15 — the feature set in scope doesn't depend on anything 16-specific. Redis is already running locally via Homebrew but isn't wired into any code yet — the design spec ties Redis usage (KEK/session cache) to the auth feature, not to setup, so it's deliberately left unused until that plan.
- Every task ends with `npm run lint` and the package's build command passing.

---

## Task 1: Backend — NestJS scaffold, tooling, and a health endpoint

**Files:**
- Create: `backend/package.json`, `backend/tsconfig.json`, `backend/tsconfig.build.json`, `backend/nest-cli.json`, `backend/.eslintrc.js`, `backend/.prettierrc`, `backend/.nvmrc`, `backend/.env.example`
- Create: `backend/src/shared/logger/logger.service.ts`, `backend/src/shared/shared.module.ts`
- Create: `backend/src/config/default.ts`
- Create: `backend/src/health/health.module.ts`, `backend/src/health/get-health/get-health.controller.ts`, `backend/src/health/get-health/get-health.service.ts`, `backend/src/health/get-health/get-health.response.ts`
- Create: `backend/src/app.module.ts`, `backend/src/main.ts`
- Test: `backend/test/health.e2e-spec.ts`, `backend/test/jest-e2e.json`

**Interfaces:**
- Produces: `ENV_PARAMS: { nodeEnv: string; port: number }` exported from `src/config/default.ts` — every later config addition extends this same object.
- Produces: `LoggerService` (implements Nest's `LoggerService` interface) at `src/shared/logger/logger.service.ts`, provided globally via `SharedModule`. Consuming classes inject it and pass their own `logNameSpace` string as the `context` argument to `log`/`warn`/`error`/`debug`.
- Produces: `GET /api/v1/health` → `{ status: 'ok' }`.

- [ ] **Step 1: Create backend project files and install dependencies**

Create `backend/package.json`:

```json
{
  "name": "password-manager-backend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "node dist/main.js",
    "start:dev": "nest start --watch",
    "lint": "eslint \"{src,test}/**/*.ts\" --fix",
    "format": "prettier --write \"src/**/*.ts\" \"test/**/*.ts\"",
    "test": "jest --passWithNoTests",
    "test:e2e": "NODE_ENV=test jest --config test/jest-e2e.json --runInBand"
  },
  "dependencies": {
    "@nestjs/common": "^10.4.4",
    "@nestjs/core": "^10.4.4",
    "@nestjs/platform-express": "^10.4.4",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "dotenv": "^16.4.5",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1",
    "winston": "^3.14.2"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.4.5",
    "@nestjs/testing": "^10.4.4",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.12",
    "@types/node": "^22.5.4",
    "@types/supertest": "^6.0.2",
    "@typescript-eslint/eslint-plugin": "^7.18.0",
    "@typescript-eslint/parser": "^7.18.0",
    "eslint": "^8.57.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-prettier": "^5.2.1",
    "jest": "^29.7.0",
    "prettier": "^3.3.3",
    "supertest": "^7.0.0",
    "ts-jest": "^29.2.5",
    "typescript": "^5.5.4"
  },
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": { "^.+\\.(t|j)s$": "ts-jest" },
    "collectCoverageFrom": ["**/*.(t|j)s"],
    "coverageDirectory": "../coverage",
    "testEnvironment": "node"
  }
}
```

Create `backend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2022",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

Create `backend/tsconfig.build.json`:

```json
{
  "extends": "./tsconfig.json",
  "exclude": ["node_modules", "test", "dist", "**/*spec.ts"]
}
```

Create `backend/nest-cli.json`:

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

Create `backend/.eslintrc.js`:

```javascript
module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: 'tsconfig.json',
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: ['plugin:@typescript-eslint/recommended', 'plugin:prettier/recommended'],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js', 'dist'],
  rules: {
    '@typescript-eslint/no-explicit-any': 'error',
    '@typescript-eslint/no-floating-promises': 'error',
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
  },
};
```

Create `backend/.prettierrc`:

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 140
}
```

Create `backend/.nvmrc`:

```
22
```

Create `backend/.env.example`:

```
NODE_ENV=development
PORT=3000
```

Run:

```bash
cd backend && npm install
```

Expected: install completes with no errors, `backend/node_modules` and `backend/package-lock.json` exist.

- [ ] **Step 2: Create the shared logger**

Create `backend/src/shared/logger/logger.service.ts`:

```typescript
import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import { createLogger, format, transports, Logger as WinstonLogger } from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  private static readonly winstonLogger: WinstonLogger = createLogger({
    level: process.env.LOG_LEVEL ?? 'info',
    format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
    transports: [new transports.Console()],
  });

  log(message: string, context?: string): void {
    LoggerService.winstonLogger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string): void {
    LoggerService.winstonLogger.error(message, { trace, context });
  }

  warn(message: string, context?: string): void {
    LoggerService.winstonLogger.warn(message, { context });
  }

  debug(message: string, context?: string): void {
    LoggerService.winstonLogger.debug(message, { context });
  }
}
```

Create `backend/src/shared/shared.module.ts`:

```typescript
import { Global, Module } from '@nestjs/common';
import { LoggerService } from './logger/logger.service';

@Global()
@Module({
  providers: [LoggerService],
  exports: [LoggerService],
})
export class SharedModule {}
```

- [ ] **Step 3: Create the typed environment config**

Create `backend/src/config/default.ts`:

```typescript
import { config as loadEnv } from 'dotenv';

loadEnv();

function requireEnv(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const ENV_PARAMS = {
  nodeEnv: requireEnv('NODE_ENV'),
  port: parseInt(requireEnv('PORT'), 10),
} as const;
```

This loads `.env` unconditionally for now — Task 2 upgrades this to branch on `NODE_ENV` once there's a `.env.test` file for it to branch to. `dotenv` never overwrites a variable already present in `process.env`, so the `NODE_ENV=test` shell prefix on `test:e2e` (added in the next step) still wins over whatever `.env` sets.

Copy the example env file so the app has something to read locally:

```bash
cp backend/.env.example backend/.env
```

- [ ] **Step 4: Write the failing e2e test for the health endpoint**

Create `backend/test/jest-e2e.json`:

```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" }
}
```

Create `backend/test/health.e2e-spec.ts`:

```typescript
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Health (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should return ok status when requesting /api/v1/health', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
```

Run: `cd backend && npm run test:e2e`
Expected: FAIL — `Cannot find module '../src/app.module'` (nothing implemented yet).

- [ ] **Step 5: Implement the health feature, AppModule, and main.ts**

Create `backend/src/health/get-health/get-health.response.ts`:

```typescript
export class GetHealthResponse {
  status: 'ok' | 'error';
}
```

Create `backend/src/health/get-health/get-health.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../shared/logger/logger.service';
import { GetHealthResponse } from './get-health.response';

@Injectable()
export class GetHealthService {
  private readonly logNameSpace = 'Health.GetHealthService';

  constructor(private readonly logger: LoggerService) {}

  getHealth(): GetHealthResponse {
    this.logger.log('Health check requested', this.logNameSpace);
    return { status: 'ok' };
  }
}
```

Create `backend/src/health/get-health/get-health.controller.ts`:

```typescript
import { Controller, Get } from '@nestjs/common';
import { GetHealthService } from './get-health.service';
import { GetHealthResponse } from './get-health.response';

@Controller('v1/health')
export class GetHealthController {
  constructor(private readonly getHealthService: GetHealthService) {}

  @Get()
  getHealth(): GetHealthResponse {
    return this.getHealthService.getHealth();
  }
}
```

Create `backend/src/health/health.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { GetHealthController } from './get-health/get-health.controller';
import { GetHealthService } from './get-health/get-health.service';

@Module({
  controllers: [GetHealthController],
  providers: [GetHealthService],
})
export class HealthModule {}
```

Create `backend/src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { SharedModule } from './shared/shared.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [SharedModule, HealthModule],
})
export class AppModule {}
```

Create `backend/src/main.ts`:

```typescript
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ENV_PARAMS } from './config/default';
import { LoggerService } from './shared/logger/logger.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    logger: new LoggerService(),
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));

  await app.listen(ENV_PARAMS.port);
}

bootstrap().catch((error: unknown) => {
  process.stderr.write(`Failed to start application: ${String(error)}\n`);
  process.exit(1);
});
```

- [ ] **Step 6: Run the e2e test again and confirm it passes**

Run: `cd backend && npm run test:e2e`
Expected: PASS — `Health (e2e) › should return ok status when requesting /api/v1/health`.

- [ ] **Step 7: Verify lint and build**

Run: `cd backend && npm run lint && npm run build`
Expected: both succeed with no errors; `backend/dist/main.js` exists.

- [ ] **Step 8: Commit**

```bash
cd backend && git add -A
git commit -m "Scaffold NestJS backend with tooling and a health endpoint"
```

---

## Task 2: Backend — PostgreSQL + TypeORM wiring and a DB-backed health check

**Files:**
- Modify: `backend/package.json` (add `typeorm`, `@nestjs/typeorm`, `pg`, `ts-node`, `tsconfig-paths`; add `migration:*` scripts)
- Modify: `backend/.env.example`, `backend/src/config/default.ts`
- Create: `backend/.env.test` (local only, gitignored), `backend/src/db/data-source.ts`, `backend/src/db/database.module.ts`, `backend/src/db/migrations/.gitkeep`
- Modify: `backend/src/app.module.ts`, `backend/src/health/get-health/get-health.response.ts`, `backend/src/health/get-health/get-health.service.ts`, `backend/src/health/get-health/get-health.controller.ts`
- Test: `backend/test/health.e2e-spec.ts` (extended assertion)

**Interfaces:**
- Consumes: `ENV_PARAMS` from Task 1, extended in place with `dbHost`, `dbPort`, `dbUsername`, `dbPassword`, `dbName`.
- Produces: a real `DataSource` available app-wide via `TypeOrmModule` (any later feature module can `@InjectDataSource()` or use `@InjectRepository()` without additional wiring), and the migration CLI (`npm run migration:generate|run|revert`) working against it.
- Produces: `GET /api/v1/health` → `{ status: 'ok', database: 'connected' }`.

- [ ] **Step 1: Create local dev and test databases**

Run:

```bash
brew services start postgresql@15
createdb password_manager_dev
createdb password_manager_test
```

Expected: both commands succeed (or report the database already exists on a re-run).

- [ ] **Step 2: Add DB env vars and local env files**

Update `backend/.env.example`:

```
NODE_ENV=development
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=password_manager_dev
```

Update `backend/.env` (created in Task 1) to match, and create `backend/.env.test`:

```
NODE_ENV=test
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=password_manager_test
```

Adjust `DB_USERNAME`/`DB_PASSWORD` in both files to match whatever local Postgres role actually owns these databases (a fresh Homebrew Postgres install usually has no password on the local Unix-socket role matching your OS username — set `DB_USERNAME` to that username and leave `DB_PASSWORD` blank if so, then confirm with `psql -d password_manager_dev -c 'select 1;'` before continuing).

These two files are already covered by the repo's root `.gitignore` (`.env.*` is ignored, `.env.example` is explicitly excluded from that ignore) — confirm with `git status` that neither `.env` nor `.env.test` shows as trackable.

- [ ] **Step 3: Add TypeORM dependencies and migration scripts**

Update `backend/package.json` dependencies (add):

```json
"@nestjs/typeorm": "^10.0.2",
"pg": "^8.12.0",
"typeorm": "^0.3.20"
```

Update `backend/package.json` devDependencies (add):

```json
"ts-node": "^10.9.2",
"tsconfig-paths": "^4.2.0"
```

Update `backend/package.json` scripts (add):

```json
"migration:generate": "typeorm-ts-node-commonjs migration:generate -d src/db/data-source.ts",
"migration:run": "typeorm-ts-node-commonjs migration:run -d src/db/data-source.ts",
"migration:revert": "typeorm-ts-node-commonjs migration:revert -d src/db/data-source.ts"
```

Run: `cd backend && npm install`
Expected: install completes with no errors.

- [ ] **Step 4: Extend ENV_PARAMS with DB config**

Update `backend/src/config/default.ts`:

```typescript
import { config as loadEnv } from 'dotenv';

loadEnv({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

function requireEnv(key: string): string {
  const value = process.env[key];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

export const ENV_PARAMS = {
  nodeEnv: requireEnv('NODE_ENV'),
  port: parseInt(requireEnv('PORT'), 10),
  dbHost: requireEnv('DB_HOST'),
  dbPort: parseInt(requireEnv('DB_PORT'), 10),
  dbUsername: requireEnv('DB_USERNAME'),
  dbPassword: process.env['DB_PASSWORD'] ?? '',
  dbName: requireEnv('DB_NAME'),
} as const;
```

`dbPassword` intentionally isn't `requireEnv`-guarded, since a local trust-auth Postgres role commonly has no password.

- [ ] **Step 5: Wire the DataSource and TypeOrmModule**

Create `backend/src/db/data-source.ts`:

```typescript
import { DataSource } from 'typeorm';
import { ENV_PARAMS } from '../config/default';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: ENV_PARAMS.dbHost,
  port: ENV_PARAMS.dbPort,
  username: ENV_PARAMS.dbUsername,
  password: ENV_PARAMS.dbPassword,
  database: ENV_PARAMS.dbName,
  entities: ['src/**/*.entity.ts'],
  migrations: ['src/db/migrations/*.ts'],
});
```

Create `backend/src/db/database.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENV_PARAMS } from '../config/default';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: ENV_PARAMS.dbHost,
      port: ENV_PARAMS.dbPort,
      username: ENV_PARAMS.dbUsername,
      password: ENV_PARAMS.dbPassword,
      database: ENV_PARAMS.dbName,
      autoLoadEntities: true,
      synchronize: false,
    }),
  ],
})
export class DatabaseModule {}
```

Create `backend/src/db/migrations/.gitkeep` (empty file — no entities exist yet, so there is nothing to migrate; this just keeps the directory in git).

Update `backend/src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { SharedModule } from './shared/shared.module';
import { DatabaseModule } from './db/database.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [SharedModule, DatabaseModule, HealthModule],
})
export class AppModule {}
```

- [ ] **Step 6: Extend the e2e test to require a DB connection, and watch it fail**

Update `backend/test/health.e2e-spec.ts`'s assertion:

```typescript
  it('should report the database as connected when requesting /api/v1/health', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'connected' });
  });
```

(Replace the existing `it(...)` block with this one — same `describe`/`beforeAll`/`afterAll` scaffolding as Task 1.)

Run: `cd backend && npm run test:e2e`
Expected: FAIL — `response.body` is `{ status: 'ok' }`, missing the `database` field.

- [ ] **Step 7: Implement the DB check in the health feature**

Update `backend/src/health/get-health/get-health.response.ts`:

```typescript
export class GetHealthResponse {
  status: 'ok' | 'error';
  database: 'connected' | 'disconnected';
}
```

Update `backend/src/health/get-health/get-health.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LoggerService } from '../../shared/logger/logger.service';
import { GetHealthResponse } from './get-health.response';

@Injectable()
export class GetHealthService {
  private readonly logNameSpace = 'Health.GetHealthService';

  constructor(
    private readonly logger: LoggerService,
    private readonly dataSource: DataSource,
  ) {}

  async getHealth(): Promise<GetHealthResponse> {
    const database = await this.checkDatabaseConnection();
    this.logger.log(`Health check requested, database=${database}`, this.logNameSpace);
    return { status: database === 'connected' ? 'ok' : 'error', database };
  }

  private async checkDatabaseConnection(): Promise<'connected' | 'disconnected'> {
    try {
      await this.dataSource.query('SELECT 1');
      return 'connected';
    } catch {
      return 'disconnected';
    }
  }
}
```

Update `backend/src/health/get-health/get-health.controller.ts`:

```typescript
import { Controller, Get } from '@nestjs/common';
import { GetHealthService } from './get-health.service';
import { GetHealthResponse } from './get-health.response';

@Controller('v1/health')
export class GetHealthController {
  constructor(private readonly getHealthService: GetHealthService) {}

  @Get()
  async getHealth(): Promise<GetHealthResponse> {
    return this.getHealthService.getHealth();
  }
}
```

- [ ] **Step 8: Run the e2e test again and confirm it passes**

Run: `cd backend && npm run test:e2e`
Expected: PASS — `Health (e2e) › should report the database as connected when requesting /api/v1/health`.

- [ ] **Step 9: Verify the migration CLI runs cleanly**

Run: `cd backend && npm run migration:run`
Expected: exits successfully reporting no pending migrations (there are none yet — this only proves the CLI can connect and read the empty `migrations` directory).

- [ ] **Step 10: Verify lint and build**

Run: `cd backend && npm run lint && npm run build`
Expected: both succeed with no errors.

- [ ] **Step 11: Commit**

```bash
cd backend && git add -A
git commit -m "Wire PostgreSQL/TypeORM and extend health check with DB connectivity"
```

---

## Task 3: Frontend — Vite + React + TypeScript scaffold, tooling, Tailwind, routing skeleton

**Files:**
- Create: `frontend/package.json`, `frontend/tsconfig.json`, `frontend/tsconfig.node.json`, `frontend/vite.config.ts`, `frontend/index.html`, `frontend/.eslintrc.cjs`, `frontend/.prettierrc`, `frontend/.nvmrc`, `frontend/tailwind.config.ts`, `frontend/postcss.config.js`
- Create: `frontend/src/main.tsx`, `frontend/src/app/app.tsx`, `frontend/src/features/home/home-page.tsx`, `frontend/src/shared/styles/index.css`, `frontend/src/setup-tests.ts`
- Test: `frontend/src/features/home/home-page.spec.tsx`

**Interfaces:**
- Produces: `App` component (`src/app/app.tsx`), rendered by `src/main.tsx` into `#root`; a `BrowserRouter` with a single `/` route rendering `HomePage`.
- Produces: `frontend/vite.config.ts` base config — Task 4 extends this same file with the PWA plugin rather than replacing it.

- [ ] **Step 1: Create frontend project files and install dependencies**

Create `frontend/package.json`:

```json
{
  "name": "password-manager-frontend",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --fix",
    "format": "prettier --write \"src/**/*.{ts,tsx,css}\"",
    "test": "vitest run"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.2"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.5.0",
    "@testing-library/react": "^16.0.1",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@typescript-eslint/eslint-plugin": "^7.18.0",
    "@typescript-eslint/parser": "^7.18.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.20",
    "eslint": "^8.57.0",
    "eslint-config-prettier": "^9.1.0",
    "eslint-plugin-jsx-a11y": "^6.10.0",
    "eslint-plugin-react-hooks": "^4.6.2",
    "eslint-plugin-react-refresh": "^0.4.11",
    "jsdom": "^25.0.0",
    "postcss": "^8.4.45",
    "prettier": "^3.3.3",
    "tailwindcss": "^3.4.10",
    "typescript": "^5.5.4",
    "vite": "^5.4.5",
    "vitest": "^2.0.5"
  }
}
```

Create `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `frontend/tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "outDir": "./node_modules/.tsc-out"
  },
  "include": ["vite.config.ts"]
}
```

(`outDir` matters here: `composite: true` requires emitting declaration output, and without an explicit `outDir` that output — `vite.config.js` / `vite.config.d.ts` — lands right next to `vite.config.ts` on every build. Pointing it into `node_modules/` keeps it out of the source tree without fighting `composite`'s requirement that emit stay enabled.)

Create `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/setup-tests.ts',
    globals: true,
  },
});
```

(`defineConfig` must come from `vitest/config`, not plain `vite` — Vite's own type doesn't know about the `test` field, so importing from `vite` fails `tsc -b` with "Object literal may only specify known properties, and 'test' does not exist in type 'UserConfigExport'".)

Create `frontend/index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Password Manager</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Create `frontend/.eslintrc.cjs`:

```javascript
module.exports = {
  root: true,
  env: { browser: true, es2022: true },
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:react-hooks/recommended',
    'plugin:jsx-a11y/recommended',
    'prettier',
  ],
  ignorePatterns: ['dist', '.eslintrc.cjs'],
  parser: '@typescript-eslint/parser',
  plugins: ['react-refresh'],
  rules: {
    'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    '@typescript-eslint/no-explicit-any': 'error',
  },
};
```

Create `frontend/.prettierrc`:

```json
{
  "singleQuote": true,
  "trailingComma": "all",
  "printWidth": 140
}
```

Create `frontend/.nvmrc`:

```
22
```

Create `frontend/tailwind.config.ts`:

```typescript
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
```

Create `frontend/postcss.config.js`:

```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
```

Run:

```bash
cd frontend && npm install
```

Expected: install completes with no errors, `frontend/node_modules` and `frontend/package-lock.json` exist.

- [ ] **Step 2: Write the failing test for the home page**

Create `frontend/src/setup-tests.ts`:

```typescript
import '@testing-library/jest-dom/vitest';
```

Create `frontend/src/features/home/home-page.spec.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomePage } from './home-page';

describe('HomePage', () => {
  it('should render the application title when rendered', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { name: 'Password Manager' })).toBeInTheDocument();
  });
});
```

Run: `cd frontend && npm test`
Expected: FAIL — `Failed to resolve import "./home-page"`.

- [ ] **Step 3: Implement the app shell**

Create `frontend/src/features/home/home-page.tsx`:

```tsx
export function HomePage(): JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-white dark:bg-slate-900">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-white">Password Manager</h1>
    </main>
  );
}
```

Create `frontend/src/app/app.tsx`:

```tsx
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from '../features/home/home-page';

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </BrowserRouter>
  );
}
```

Create `frontend/src/shared/styles/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

Create `frontend/src/main.tsx`:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/app';
import './shared/styles/index.css';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 4: Run the test again and confirm it passes**

Run: `cd frontend && npm test`
Expected: PASS — `HomePage › should render the application title when rendered`.

- [ ] **Step 5: Verify lint and build**

Run: `cd frontend && npm run lint && npm run build`
Expected: both succeed with no errors; `frontend/dist/index.html` exists.

- [ ] **Step 6: Commit**

```bash
cd frontend && git add -A
git commit -m "Scaffold Vite/React frontend with tooling, Tailwind, and a routed home page"
```

---

## Task 4: Frontend — PWA manifest, service worker, and installable icons

**Files:**
- Modify: `frontend/package.json` (add `vite-plugin-pwa`), `frontend/vite.config.ts`, `frontend/index.html`
- Create: `frontend/scripts/generate-placeholder-icons.mjs`, `frontend/public/icons/icon-192.png`, `frontend/public/icons/icon-512.png`

**Interfaces:**
- Consumes: the Vite app from Task 3 (extends the same `vite.config.ts`, doesn't replace it).
- Produces: on `npm run build`, `dist/manifest.webmanifest` and a generated service worker (`dist/sw.js`) — later phases don't need to touch either; any new static asset just needs to be under `public/` or `src/` to be auto-precached.

- [ ] **Step 1: Generate placeholder app icons**

Create `frontend/scripts/generate-placeholder-icons.mjs`:

```javascript
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lengthBuf = Buffer.alloc(4);
  lengthBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lengthBuf, typeBuf, data, crcBuf]);
}

function generateSolidPng(size, [r, g, b]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const rowLength = 1 + size * 3;
  const raw = Buffer.alloc(rowLength * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * rowLength;
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const pixelStart = rowStart + 1 + x * 3;
      raw[pixelStart] = r;
      raw[pixelStart + 1] = g;
      raw[pixelStart + 2] = b;
    }
  }

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const brandColor = [79, 70, 229];
mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', generateSolidPng(192, brandColor));
writeFileSync('public/icons/icon-512.png', generateSolidPng(512, brandColor));
```

Run:

```bash
cd frontend && node scripts/generate-placeholder-icons.mjs
sips -g pixelWidth -g pixelHeight public/icons/icon-192.png
sips -g pixelWidth -g pixelHeight public/icons/icon-512.png
```

Expected: `sips` reports `pixelWidth: 192` / `pixelHeight: 192` for the first file and `512`/`512` for the second — this is a real, valid PNG, not a placeholder file. (These are solid brand-color squares — visual branding/icon design is a future design task, not something this scaffolding step needs to solve.)

- [ ] **Step 2: Add the PWA plugin**

Update `frontend/package.json` devDependencies (add):

```json
"vite-plugin-pwa": "^0.20.1"
```

Run: `cd frontend && npm install`

Update `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Password Manager',
        short_name: 'Passwords',
        description: 'Personal password manager with vaults, templates, and sharing.',
        theme_color: '#4f46e5',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        navigateFallback: '/index.html',
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/setup-tests.ts',
    globals: true,
  },
});
```

Update `frontend/index.html` to add the theme-color meta tag inside `<head>` (the manifest link and service-worker registration script are injected automatically by the plugin at build time — nothing else to add by hand):

```html
    <meta name="theme-color" content="#4f46e5" />
```

- [ ] **Step 3: Build and verify the PWA output**

Run: `cd frontend && npm run build`
Expected: succeeds with no errors.

Run:

```bash
test -f frontend/dist/manifest.webmanifest && echo "manifest present"
test -f frontend/dist/sw.js && echo "service worker present"
node -e "const m = JSON.parse(require('node:fs').readFileSync('./frontend/dist/manifest.webmanifest', 'utf8')); if (m.name !== 'Password Manager' || m.icons.length !== 2) { throw new Error('manifest content unexpected'); } console.log('manifest content OK');"
```

Expected: all three lines print their success message — `manifest present`, `service worker present`, `manifest content OK`.

- [ ] **Step 4: Verify lint and build once more**

Run: `cd frontend && npm run lint && npm run build`
Expected: both succeed with no errors.

- [ ] **Step 5: Commit**

```bash
cd frontend && git add -A
git commit -m "Add PWA manifest, service worker, and installable icons"
```
