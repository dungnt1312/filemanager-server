# Phase 1: Project Setup & Config

## Priority: P1 — Critical (blocks all other phases)
## Status: Pending
## Effort: 3h

## Overview

Initialize Bun monorepo workspace with 3 packages: `apps/server`, `apps/web`, `packages/sdk`. Configure TypeScript, linting, env management.

## Related Code Files

- [NEW] `package.json` — workspace root
- [NEW] `bunfig.toml` — Bun workspace config
- [NEW] `tsconfig.json` — root TypeScript config
- [NEW] `.env.example` — environment template
- [NEW] `.gitignore`
- [NEW] `apps/server/package.json`
- [NEW] `apps/server/tsconfig.json`
- [NEW] `apps/server/src/index.ts` — Express app entry
- [NEW] `apps/server/src/config/env.ts` — env validation (zod)
- [NEW] `apps/server/src/config/storage.ts` — FlyDrive provider config
- [NEW] `apps/web/package.json`
- [NEW] `apps/web/tsconfig.json`
- [NEW] `apps/web/vite.config.ts`
- [NEW] `apps/web/index.html`
- [NEW] `apps/web/src/main.tsx`
- [NEW] `packages/sdk/package.json`
- [NEW] `packages/sdk/tsconfig.json`
- [NEW] `packages/sdk/src/index.ts`

## Implementation Steps

### 1. Init Bun workspace root
```bash
bun init
```

Configure `package.json` workspaces:
```json
{
  "name": "filemanager",
  "private": true,
  "workspaces": ["apps/*", "packages/*"]
}
```

### 2. Create `apps/server`
```bash
mkdir -p apps/server/src/config
```

Install dependencies:
```bash
cd apps/server && bun add express cors helmet morgan compression
bun add -d @types/express @types/cors @types/morgan typescript
```

Create Express entry point `src/index.ts`:
```typescript
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';

const app = express();
app.use(cors());
app.use(helmet());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(env.PORT, () => {
  console.log(`Storage service running on :${env.PORT}`);
});
```

### 3. Create env config with Zod validation
```bash
bun add zod dotenv
```

`src/config/env.ts`:
```typescript
import { z } from 'zod';
import 'dotenv/config';

const schema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  JWT_SECRET: z.string().min(32),
  STORAGE_DRIVER: z.enum(['local', 's3', 'minio']).default('local'),
  STORAGE_LOCAL_ROOT: z.string().default('./storage'),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ACCESS_KEY: z.string().optional(),
  S3_SECRET_KEY: z.string().optional(),
  S3_ENDPOINT: z.string().optional(), // MinIO endpoint
  DATABASE_URL: z.string().default('./data/storage.db'),
});

export const env = schema.parse(process.env);
export type Env = z.infer<typeof schema>;
```

### 4. Create `apps/web` with Vite + React
```bash
cd apps/web && bun create vite . --template react-ts
```

### 5. Create `packages/sdk` scaffold
```bash
mkdir -p packages/sdk/src
```

Minimal `src/index.ts`:
```typescript
export { StorageClient } from './client';
export type { StorageClientConfig, FileInfo } from './types';
```

### 6. Create `.env.example`
```env
PORT=3000
NODE_ENV=development
JWT_SECRET=your-secret-key-at-least-32-chars-long
STORAGE_DRIVER=local
STORAGE_LOCAL_ROOT=./storage
# S3/MinIO (optional)
S3_BUCKET=
S3_REGION=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_ENDPOINT=
DATABASE_URL=./data/storage.db
```

### 7. Create `.gitignore`
```
node_modules/
dist/
.env
*.db
storage/
.turbo/
```

## Todo List

- [ ] Init workspace root with `package.json`, `bunfig.toml`
- [ ] Setup `apps/server` with Express + TypeScript
- [ ] Env validation with Zod
- [ ] Setup `apps/web` with Vite + React
- [ ] Setup `packages/sdk` scaffold
- [ ] Create `.env.example` and `.gitignore`
- [ ] Verify `bun install` + `bun run dev` works for server

## Success Criteria

- `bun install` resolves all workspace deps
- `bun run --filter server dev` starts Express on configured port
- `bun run --filter web dev` starts Vite dev server
- Env validation rejects invalid configs with clear errors

## Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| Bun workspace compat issues | Medium | Fall back to npm workspaces if needed |
| Express + Bun edge cases | Low | Bun has mature Express support |
