# Phase 3: Auth System

## Priority: P1 — Critical (blocks all authenticated endpoints)
## Status: Pending
## Effort: 5h

## Overview

Implement dual auth: JWT for dashboard users (login/register), API key for project access from external apps. Middleware validates both, sets `req.auth` context.

## Related Code Files

- [NEW] `apps/server/src/modules/auth/auth-routes.ts`
- [NEW] `apps/server/src/modules/auth/auth-service.ts`
- [NEW] `apps/server/src/modules/auth/auth-controller.ts`
- [NEW] `apps/server/src/middleware/auth-middleware.ts` — JWT + API key validation
- [NEW] `apps/server/src/middleware/project-middleware.ts` — project scope injection
- [NEW] `apps/server/src/modules/projects/project-routes.ts`
- [NEW] `apps/server/src/modules/projects/project-service.ts`
- [NEW] `apps/server/src/modules/projects/project-controller.ts`
- [NEW] `apps/server/src/utils/hash.ts` — password + API key hashing
- [NEW] `apps/server/src/utils/nanoid.ts` — ID generation
- [NEW] `apps/server/src/types/express.d.ts` — req.auth type augmentation

## Architecture

### Auth Flow
```
Dashboard user:
  POST /api/auth/register → hash password → insert user → return JWT
  POST /api/auth/login → verify password → return JWT + refresh token
  
  Subsequent requests:
  Authorization: Bearer <jwt> → middleware decodes → sets req.auth.user

External project:
  X-API-Key: pk_xxx → middleware hashes → lookup in api_keys table
  → sets req.auth.project + req.auth.apiKey

Combined (dashboard managing specific project):
  Authorization: Bearer <jwt>
  X-Project-Id: <project_id>
  → middleware verifies JWT + checks project ownership → sets both
```

### JWT Payload
```typescript
interface JWTPayload {
  sub: string;      // user.id
  email: string;
  role: string;     // admin | user
  iat: number;
  exp: number;
}
```

### API Key Format
```
pk_<project_slug>_<random32chars>
```
- Prefix `pk_` identifies it as project key
- Project slug for human readability
- Random 32 chars for security
- Store hashed (SHA-256) in DB, return plain only on creation

## Implementation Steps

### 1. Install auth deps
```bash
cd apps/server
bun add jsonwebtoken bcryptjs nanoid
bun add -d @types/jsonwebtoken @types/bcryptjs
```

### 2. Create utility helpers

`src/utils/hash.ts`:
```typescript
import bcrypt from 'bcryptjs';
import { createHash } from 'crypto';

export const hashPassword = (password: string) => bcrypt.hash(password, 12);
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
export const hashApiKey = (key: string) => createHash('sha256').update(key).digest('hex');
```

`src/utils/nanoid.ts`:
```typescript
import { nanoid } from 'nanoid';
export const generateId = () => nanoid(21);
export const generateApiKey = (slug: string) => `pk_${slug}_${nanoid(32)}`;
```

### 3. Create auth middleware (`src/middleware/auth-middleware.ts`)
- Check `Authorization: Bearer` header → decode JWT → set `req.auth.user`
- Check `X-API-Key` header → hash → lookup in `api_keys` → set `req.auth.project`
- Export: `requireAuth()`, `requireApiKey()`, `requireAny()` middleware variants

### 4. Create auth controller & routes
```
POST   /api/auth/register  — { email, password, name }
POST   /api/auth/login     — { email, password } → { token, refreshToken, user }
POST   /api/auth/refresh   — { refreshToken } → { token }
GET    /api/auth/me         — current user info
```

### 5. Create project controller & routes
```
GET    /api/projects           — list user's projects
POST   /api/projects           — { name, slug, description }
PATCH  /api/projects/:id       — update project
DELETE /api/projects/:id       — delete project (+ cascade files)
POST   /api/projects/:id/keys  — create API key → return plain key once
GET    /api/projects/:id/keys  — list API keys (masked)
DELETE /api/projects/:id/keys/:keyId — revoke API key
```

### 6. Project middleware (`src/middleware/project-middleware.ts`)
- For API key auth: auto-scope to the key's project
- For JWT auth: require `X-Project-Id` header or `:projectId` param
- Verify user owns the project (or is admin)
- Set `req.project` on context

### 7. Type augmentation (`src/types/express.d.ts`)
```typescript
declare global {
  namespace Express {
    interface Request {
      auth?: {
        user?: { id: string; email: string; role: string };
        project?: { id: string; slug: string };
        apiKey?: { id: string; permissions: string[] };
      };
      project?: { id: string; slug: string; storageQuota: number };
    }
  }
}
```

## Todo List

- [ ] Install auth deps (jsonwebtoken, bcryptjs, nanoid)
- [ ] Create hash + nanoid utilities
- [ ] Implement auth middleware (JWT + API key)
- [ ] Implement auth controller (register, login, refresh, me)
- [ ] Implement project controller (CRUD + API key management)
- [ ] Project scope middleware
- [ ] Express type augmentation
- [ ] Test: register → login → create project → generate API key → use API key

## Success Criteria

- Register → login → get JWT → access protected endpoint
- Create project → generate API key → use API key to access project-scoped endpoint
- Invalid JWT returns 401
- Invalid API key returns 401
- API key scoped to correct project only
- Password stored as bcrypt hash (cost 12)
- API key stored as SHA-256 hash, plain returned only once

## Security Considerations

- Bcrypt cost factor 12 (good balance speed/security)
- JWT expiry: 1h access, 7d refresh
- API keys hashed with SHA-256 (one-way)
- Rate limit on auth endpoints (Phase 8)
- Validate email format + password strength
