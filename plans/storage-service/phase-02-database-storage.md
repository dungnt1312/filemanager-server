# Phase 2: Database & Storage Layer

## Priority: P1 — Critical (blocks API layer)
## Status: ✅ Completed
## Effort: 6h

## Overview

Setup SQLite database with Drizzle ORM for metadata storage. Configure FlyDrive storage abstraction with local/S3/MinIO drivers. Build storage service wrapper.

## Key Insights

- FlyDrive's S3 driver works with MinIO via endpoint override — same config, different endpoint
- SQLite in WAL mode handles normal concurrent reads well; single-writer is fine for our scale
- Drizzle's `bun:sqlite` driver gives native performance
- File metadata in DB enables cross-provider features (search, ACL, sharing)

## Related Code Files

- `apps/server/src/database/schema.ts` — Drizzle schema definitions
- `apps/server/src/database/index.ts` — DB connection + Drizzle instance
- `apps/server/src/database/migrations/` — auto-generated migrations
- `apps/server/src/storage/project-disk-factory.ts` — **per-project** FlyDrive Disk factory (LRU cached, reads config from DB)
- `apps/server/src/storage/storage-service.ts` — business logic wrapper (resolves disk per projectId)
- `apps/server/drizzle.config.ts`

> ⚠️ `storage-factory.ts` (global env-based factory) was **removed** — superseded by `project-disk-factory.ts`.

## Architecture

### Database Schema

```sql
-- Users (dashboard access)
CREATE TABLE users (
  id TEXT PRIMARY KEY,        -- nanoid
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  role TEXT DEFAULT 'user',   -- admin | user
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Projects (namespace isolation, with per-project storage config)
CREATE TABLE projects (
  id TEXT PRIMARY KEY,        -- nanoid
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  storage_quota INTEGER DEFAULT 0,  -- bytes, 0 = unlimited
  storage_used INTEGER DEFAULT 0,
  owner_id TEXT NOT NULL REFERENCES users(id),
  -- Per-project storage configuration (overrides global env)
  storage_driver TEXT DEFAULT 'local',  -- local | s3 | minio | ftp | sftp
  storage_bucket TEXT,
  storage_region TEXT,
  storage_endpoint TEXT,
  storage_access_key TEXT,
  storage_secret_key TEXT,
  -- FTP/SFTP configuration
  storage_host TEXT,
  storage_port INTEGER,
  storage_username TEXT,
  storage_password TEXT,
  storage_root_dir TEXT,
  storage_secure INTEGER DEFAULT 0,
  storage_private_key TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- API Keys (project auth for external apps)
CREATE TABLE api_keys (
  id TEXT PRIMARY KEY,
  key_hash TEXT UNIQUE NOT NULL,  -- hashed API key
  key_prefix TEXT NOT NULL,       -- first 8 chars for identification
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  permissions TEXT DEFAULT 'read,write',  -- comma-separated
  expires_at INTEGER,
  last_used_at INTEGER,
  created_at INTEGER NOT NULL
);

-- File metadata
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  path TEXT NOT NULL,             -- full path within project namespace
  name TEXT NOT NULL,
  size INTEGER NOT NULL,
  mime_type TEXT,
  is_directory INTEGER DEFAULT 0, -- boolean
  parent_path TEXT,               -- for folder hierarchy
  storage_key TEXT NOT NULL,      -- actual key in storage provider
  checksum TEXT,                  -- MD5/SHA256
  uploaded_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(project_id, path)
);

-- Share links
CREATE TABLE shares (
  id TEXT PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,     -- public access token
  file_id TEXT NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id),
  expires_at INTEGER,
  password_hash TEXT,             -- optional password protection
  max_downloads INTEGER,
  download_count INTEGER DEFAULT 0,
  created_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL
);
```

### Per-Project Disk Factory

Storage config is stored **per-project** in the DB. `project-disk-factory.ts` resolves the correct `Disk` based on the project's own config, with an in-memory LRU cache (max 50 entries) to avoid recreating connections on every request.

```typescript
// project-disk-factory.ts
export function getProjectDisk(projectId: string, config: ProjectStorageConfig): Disk {
  const hash = configHash(config);
  const cached = diskCache.get(projectId);
  if (cached && cached.configHash === hash) return cached.disk;

  const disk = createDiskFromConfig(projectId, config); // local | s3 | minio
  diskCache.set(projectId, { disk, configHash: hash });
  return disk;
}

// StorageService resolves disk per-request:
async function resolveDisk(projectId: string): Promise<Disk> {
  const project = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  return getProjectDisk(projectId, project as ProjectStorageConfig);
}
```

## Implementation Steps

### 1. Install deps
```bash
cd apps/server
bun add drizzle-orm flydrive @flydrive/s3 @aws-sdk/client-s3
bun add -d drizzle-kit
```

### 2. Create Drizzle schema (`src/database/schema.ts`)
Define tables: `users`, `projects`, `apiKeys`, `files`, `shares` as shown above using Drizzle's SQLite column builders.

### 3. Create DB connection (`src/database/index.ts`)
```typescript
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import * as schema from './schema';
import { env } from '../config/env';

const sqlite = new Database(env.DATABASE_URL);
sqlite.exec('PRAGMA journal_mode = WAL');
sqlite.exec('PRAGMA foreign_keys = ON');

export const db = drizzle(sqlite, { schema });
```

### 4. Create drizzle.config.ts
```typescript
import { defineConfig } from 'drizzle-kit';
export default defineConfig({
  schema: './src/database/schema.ts',
  out: './src/database/migrations',
  dialect: 'sqlite',
  dbCredentials: { url: process.env.DATABASE_URL || './data/storage.db' },
});
```

### 5. Generate & run migrations
```bash
bunx drizzle-kit generate
bunx drizzle-kit migrate
```

### 6. ~~Create StorageFactory~~ → Create Per-Project Disk Factory (`src/storage/project-disk-factory.ts`)
Implement `getProjectDisk(projectId, config)` with LRU cache, and `invalidateProjectDisk(projectId)` for when project config changes. `storage-factory.ts` (global env-based) was removed.

### 7. Create StorageService (`src/storage/storage-service.ts`)
Wrapper with methods:
- `put(projectId, path, content, options)` — upload + save metadata to DB
- `get(projectId, path)` — read file from storage
- `delete(projectId, path)` — remove file + metadata
- `list(projectId, prefix, options)` — list from DB (not storage) for consistency
- `move(projectId, oldPath, newPath)` — rename/move in storage + update DB
- `getSignedUrl(projectId, path, expiresIn)` — presigned URL
- `getMetadata(projectId, path)` — from DB
- `calculateProjectUsage(projectId)` — sum file sizes from DB

### 8. Create DB indexes for performance
- `files`: composite index on `(project_id, parent_path)` for folder listing
- `files`: composite index on `(project_id, path)` for path lookup
- `api_keys`: index on `key_hash` for fast lookup
- `shares`: index on `token` for public access

## Todo List

- [x] Install Drizzle ORM + FlyDrive deps
- [x] Create Drizzle schema for all 5 tables (incl. per-project storage columns)
- [x] Setup DB connection with WAL mode
- [x] Generate & run initial migration
- [x] Create per-project disk factory (`project-disk-factory.ts`) with LRU cache
- [x] Remove global `storage-factory.ts` (replaced by per-project approach)
- [x] Create StorageService wrapper (all ops resolve disk per-projectId)
- [x] Add DB indexes
- [x] Test with local driver (upload/download/list/delete)

## Success Criteria

- Schema created, migration runs clean
- StorageService.put() saves file + metadata
- StorageService.list() returns files from DB with correct parent_path filtering
- Each project can use a different storage provider (local/s3/minio) configured in DB
- WAL mode enabled, foreign keys enforced

## Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| FlyDrive API changes | Medium | Pin version, check changelog |
| SQLite lock under load | Low | WAL mode + connection pooling |
| `bun:sqlite` Drizzle compat | Low | Well-supported combo, verify during setup |
