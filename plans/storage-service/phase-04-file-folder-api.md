# Phase 4: File & Folder API

## Priority: P1 — Core features
## Status: Pending
## Effort: 8h

## Overview

Implement complete file and folder CRUD operations. Multipart upload, download, presigned URLs, thumbnail generation with sharp, bulk operations.

## Related Code Files

- [NEW] `apps/server/src/modules/files/file-routes.ts`
- [NEW] `apps/server/src/modules/files/file-service.ts`
- [NEW] `apps/server/src/modules/files/file-controller.ts`
- [NEW] `apps/server/src/modules/files/file-validator.ts` — Zod schemas
- [NEW] `apps/server/src/modules/folders/folder-routes.ts`
- [NEW] `apps/server/src/modules/folders/folder-service.ts`
- [NEW] `apps/server/src/modules/folders/folder-controller.ts`
- [NEW] `apps/server/src/utils/thumbnail-service.ts` — sharp image processing
- [NEW] `apps/server/src/utils/mime-utils.ts` — MIME type detection
- [NEW] `apps/server/src/middleware/upload-middleware.ts` — multer/busboy config

## Architecture

### Storage Key Convention
```
{project_id}/{user_path}
```
Example: `proj_abc123/images/photo.jpg` → stored in provider under this key.

### Thumbnail Strategy
```
Original:  {project_id}/images/photo.jpg
Thumbnail: {project_id}/.thumbnails/images/photo_200x200.webp
```
- Generate on first request, cache in storage
- Support sizes: 100, 200, 400, 800
- Format: always WebP for efficiency
- Only for image MIME types

### API Endpoints

```
# Files
GET    /api/files                    — list files (query: path, page, limit, sort)
POST   /api/files/upload             — multipart upload (supports multiple files)
POST   /api/files/upload-url         — get presigned upload URL
GET    /api/files/:id                — file metadata
GET    /api/files/:id/download       — download file (stream)
GET    /api/files/:id/thumbnail      — get/generate thumbnail (query: w, h)
PATCH  /api/files/:id                — rename/move
POST   /api/files/move               — bulk move
POST   /api/files/copy               — bulk copy
DELETE /api/files/:id                — delete single file
POST   /api/files/bulk-delete        — { ids: string[] }
GET    /api/files/search             — search by name (query: q, path)

# Folders
POST   /api/folders                  — create folder { path, name }
GET    /api/folders/tree             — get folder tree for project
PATCH  /api/folders/:id              — rename folder (cascades to children)
DELETE /api/folders/:id              — delete folder + contents
```

## Implementation Steps

### 1. Install deps
```bash
cd apps/server
bun add sharp multer mime-types
bun add -d @types/multer @types/mime-types
```

### 2. Upload middleware (`src/middleware/upload-middleware.ts`)
```typescript
import multer from 'multer';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB max
    files: 20, // max 20 files per request
  },
});
```

### 3. File service (`src/modules/files/file-service.ts`)
Core methods:
```typescript
class FileService {
  async upload(projectId: string, path: string, file: Buffer, metadata: UploadMeta)
  async download(projectId: string, fileId: string): ReadableStream
  async getMetadata(projectId: string, fileId: string): FileRecord
  async list(projectId: string, parentPath: string, opts: ListOptions): PaginatedResult
  async rename(projectId: string, fileId: string, newName: string)
  async move(projectId: string, fileId: string, newPath: string)
  async copy(projectId: string, fileId: string, destPath: string)
  async delete(projectId: string, fileId: string)
  async bulkDelete(projectId: string, fileIds: string[])
  async search(projectId: string, query: string, parentPath?: string)
  async getPresignedUploadUrl(projectId: string, path: string, contentType: string)
  async getPresignedDownloadUrl(projectId: string, fileId: string, expiresIn: number)
}
```

### 4. Thumbnail service (`src/utils/thumbnail-service.ts`)
```typescript
import sharp from 'sharp';

class ThumbnailService {
  async generate(buffer: Buffer, width: number, height: number): Buffer {
    return sharp(buffer)
      .resize(width, height, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer();
  }

  async getOrGenerate(projectId: string, fileId: string, w: number, h: number): string {
    // 1. Check if thumbnail exists in storage
    // 2. If not, fetch original, generate, save to storage
    // 3. Return URL/stream
  }
}
```

### 5. Folder service (`src/modules/folders/folder-service.ts`)
```typescript
class FolderService {
  async create(projectId: string, parentPath: string, name: string)
  async getTree(projectId: string): FolderNode[]  // recursive tree from DB
  async rename(projectId: string, folderId: string, newName: string)
    // → cascade update all children paths in DB + storage
  async delete(projectId: string, folderId: string)
    // → cascade delete all files in storage + DB
}
```

### 6. Input validation with Zod
```typescript
const uploadSchema = z.object({
  path: z.string().regex(/^[a-zA-Z0-9\/_\-. ]+$/).default('/'),
});

const listSchema = z.object({
  path: z.string().default('/'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
  sort: z.enum(['name', 'size', 'date']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});
```

### 7. Wire routes to Express app
Register all routes under `/api/files` and `/api/folders` with appropriate auth middleware.

## Todo List

- [ ] Install sharp, multer, mime-types
- [ ] Upload middleware (memory storage, size limits)
- [ ] FileService — upload (multipart → storage + DB)
- [ ] FileService — download (stream from storage)
- [ ] FileService — list with pagination + sorting
- [ ] FileService — rename/move (update storage key + DB)
- [ ] FileService — copy
- [ ] FileService — delete + bulk delete
- [ ] FileService — search by filename
- [ ] FileService — presigned upload/download URLs
- [ ] ThumbnailService — generate + cache thumbnails
- [ ] FolderService — create/rename/delete with cascade
- [ ] FolderService — tree view query
- [ ] Zod validation on all inputs
- [ ] Wire all routes

## Success Criteria

- Upload file → appears in storage + DB metadata correct
- Download returns correct file stream with proper Content-Type
- List with pagination returns correct page/total
- Rename updates both storage key and DB path
- Delete removes from storage + DB
- Bulk delete handles 20+ files
- Thumbnail generated on first request, cached on subsequent
- Presigned URL works for direct upload/download
- Folder create/rename/delete cascades correctly
- Search finds files by partial name match

## Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| Sharp + Bun compat | Medium | Test early; sharp has wasm fallback |
| Large file upload memory | Medium | Use streaming for >50MB files |
| Folder rename cascade performance | Low | Batch update + DB transaction |
| Path traversal attacks | High | Validate + sanitize all paths, FlyDrive has built-in protection |

## Security Considerations

- Validate file paths: no `..`, no absolute paths, alphanumeric + safe chars only
- MIME type validation (don't trust client Content-Type)
- File size limits enforced at middleware level
- Project isolation: all queries scoped by `project_id`
