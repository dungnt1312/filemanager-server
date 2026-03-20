# Phase 7: SDK Client Package

## Priority: P2 — Enables multi-project usage
## Status: Pending
## Effort: 3h

## Overview

Build `@vibercode/storage-sdk` npm package — lightweight TypeScript client for external projects to interact with the storage service via API key auth.

## Related Code Files

- [NEW] `packages/sdk/src/index.ts` — public API exports
- [NEW] `packages/sdk/src/client.ts` — StorageClient class
- [NEW] `packages/sdk/src/types.ts` — TypeScript interfaces
- [NEW] `packages/sdk/src/errors.ts` — custom error classes
- [NEW] `packages/sdk/package.json` — publish config
- [NEW] `packages/sdk/tsconfig.json`
- [NEW] `packages/sdk/README.md` — usage docs

## Architecture

### SDK Design Principles
- Zero dependencies (use native `fetch`)
- Tree-shakeable ESM + CJS dual output
- Full TypeScript types
- Promise-based async API
- Configurable: endpoint, API key, timeout

### API Surface
```typescript
class StorageClient {
  constructor(config: StorageClientConfig)

  // Files
  upload(path: string, file: File | Buffer | Blob, options?: UploadOptions): Promise<FileInfo>
  download(path: string): Promise<ReadableStream>
  delete(path: string): Promise<void>
  bulkDelete(paths: string[]): Promise<void>
  move(fromPath: string, toPath: string): Promise<FileInfo>
  copy(fromPath: string, toPath: string): Promise<FileInfo>
  getInfo(path: string): Promise<FileInfo>

  // Listing
  list(path?: string, options?: ListOptions): Promise<PaginatedResult<FileInfo>>
  search(query: string, path?: string): Promise<FileInfo[]>

  // URLs
  getSignedUrl(path: string, options?: SignedUrlOptions): Promise<string>
  getUploadUrl(path: string, contentType: string): Promise<string>
  getThumbnailUrl(path: string, options?: ThumbnailOptions): Promise<string>

  // Folders
  createFolder(path: string): Promise<FileInfo>
  deleteFolder(path: string): Promise<void>

  // Sharing
  createShare(path: string, options?: ShareOptions): Promise<ShareInfo>
  deleteShare(shareId: string): Promise<void>
}
```

## Implementation Steps

### 1. Setup package
```json
{
  "name": "@vibercode/storage-sdk",
  "version": "0.1.0",
  "type": "module",
  "main": "dist/index.cjs",
  "module": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts",
    "dev": "tsup src/index.ts --format cjs,esm --dts --watch"
  }
}
```

### 2. Types (`src/types.ts`)
```typescript
export interface StorageClientConfig {
  endpoint: string;
  apiKey: string;
  timeout?: number;  // ms, default 30000
}

export interface FileInfo {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string;
  isDirectory: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface UploadOptions {
  contentType?: string;
  onProgress?: (progress: number) => void;
}

export interface ListOptions {
  page?: number;
  limit?: number;
  sort?: 'name' | 'size' | 'date';
  order?: 'asc' | 'desc';
}
```

### 3. Client implementation (`src/client.ts`)
- Use native `fetch` (no axios dependency)
- Auto-attach `X-API-Key` header
- Handle errors → throw typed `StorageError`
- Upload: use `FormData` for multipart, `XMLHttpRequest` for progress callback
- Streaming download support

### 4. Error handling (`src/errors.ts`)
```typescript
export class StorageError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public code: string
  ) { super(message); }
}

export class AuthError extends StorageError { ... }
export class NotFoundError extends StorageError { ... }
export class QuotaExceededError extends StorageError { ... }
```

### 5. Build with tsup
```bash
bun add -d tsup
bunx tsup src/index.ts --format cjs,esm --dts
```

### 6. Write README.md with usage examples

## Todo List

- [ ] Package setup (package.json, tsconfig, tsup)
- [ ] TypeScript interfaces
- [ ] StorageClient class with fetch-based HTTP
- [ ] Error classes
- [ ] Upload with progress support
- [ ] Download streaming
- [ ] All CRUD methods
- [ ] Build & verify output (ESM + CJS + types)
- [ ] README with examples

## Success Criteria

- `import { StorageClient } from '@vibercode/storage-sdk'` works
- Upload + download + list + delete all functional
- Upload progress callback fires correctly
- TypeScript types exported and usable
- Builds to ESM + CJS + .d.ts
- Zero runtime dependencies
