# Phase 6: Sharing & Advanced Features

## Priority: P2 — Enhancement
## Status: Pending
## Effort: 4h

## Overview

Implement file sharing (public links with optional password/expiry), quota management, and storage usage tracking.

## Related Code Files

- [NEW] `apps/server/src/modules/shares/share-routes.ts`
- [NEW] `apps/server/src/modules/shares/share-service.ts`
- [NEW] `apps/server/src/modules/shares/share-controller.ts`
- [MODIFY] `apps/server/src/modules/files/file-service.ts` — quota checks on upload
- [MODIFY] `apps/server/src/modules/projects/project-service.ts` — usage tracking
- [NEW] `apps/web/src/components/file-manager/share-dialog.tsx`
- [NEW] `apps/web/src/pages/shared-file-page.tsx` — public share viewer

## Architecture

### Share Flow
```
User creates share:
  POST /api/shares { fileId, expiresIn?, password?, maxDownloads? }
  → Returns: { shareUrl: "https://domain/s/abc123token" }

Public access:
  GET /s/:token → renders shared-file-page
  → Shows file preview + download button
  → If password protected, shows password form first
  → Increments download_count
  → Checks expiry + max downloads
```

### Quota System
```
Project quota = storage_quota field (bytes, 0 = unlimited)
On upload:
  1. Check: project.storage_used + file.size <= project.storage_quota
  2. If over → 413 Payload Too Large
  3. If ok → upload + UPDATE projects SET storage_used = storage_used + file.size
On delete:
  → UPDATE projects SET storage_used = storage_used - file.size
```

## Implementation Steps

### 1. Share service
```typescript
class ShareService {
  async create(opts: CreateShareOpts): ShareRecord
  async getByToken(token: string): ShareWithFile
  async verifyPassword(shareId: string, password: string): boolean
  async incrementDownload(shareId: string): void
  async delete(shareId: string): void
  async listByProject(projectId: string): ShareRecord[]
  async cleanup(): void  // remove expired shares (cron job)
}
```

### 2. Share routes
```
POST   /api/shares              — create share (auth required)
GET    /api/shares               — list project shares (auth required)
DELETE /api/shares/:id           — revoke share (auth required)
GET    /s/:token                 — public: get share info
GET    /s/:token/download        — public: download shared file
POST   /s/:token/verify          — public: verify share password
```

### 3. Quota management
- Add quota check middleware on upload routes
- Track `storage_used` in projects table
- API: `GET /api/projects/:id/usage` returns quota/used/percentage

### 4. Share dialog (UI)
- Modal: select expiry (1h, 24h, 7d, 30d, never)
- Optional password field
- Optional max downloads
- Copy share URL button
- QR code generation (bonus)

### 5. Shared file public page
- Standalone page (no auth required)
- Show file name, size, type
- Preview if image/text
- Download button
- Password form if protected

## Todo List

- [ ] Share service (create, verify, download, cleanup)
- [ ] Share API routes
- [ ] Public share page (no auth)
- [ ] Share dialog component in file manager
- [ ] Quota check middleware on upload
- [ ] Storage usage tracking (increment/decrement)
- [ ] Usage API endpoint

## Success Criteria

- Create share → get public URL → access file without auth
- Password-protected share requires correct password
- Expired share returns 410 Gone
- Max downloads enforced
- Upload rejected when quota exceeded
- Storage usage updated correctly on upload/delete
