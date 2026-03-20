# Phase 8: Testing & Polish

## Priority: P2
## Status: Pending
## Effort: 3h

## Overview

Add API tests, rate limiting, error handling polish, CORS config, logging, and production readiness.

## Related Code Files

- [NEW] `apps/server/src/middleware/rate-limiter.ts`
- [NEW] `apps/server/src/middleware/error-handler.ts` — global error handler
- [NEW] `apps/server/src/utils/logger.ts` — structured logging
- [MODIFY] `apps/server/src/index.ts` — add middleware chain
- [MODIFY] `apps/web/vite.config.ts` — proxy + production build

## Implementation Steps

### 1. Global error handler
```typescript
// Catch all errors → consistent JSON response
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  const response = {
    error: { code: err.code || 'INTERNAL_ERROR', message: err.message },
  };
  if (env.NODE_ENV === 'development') response.error.stack = err.stack;
  res.status(status).json(response);
});
```

### 2. Rate limiting
```bash
bun add express-rate-limit
```
- Auth endpoints: 5 req/min per IP
- Upload endpoints: 30 req/min per API key
- General API: 100 req/min per API key

### 3. Structured logging
```bash
bun add pino pino-pretty
```
- Request logging (method, path, status, duration)
- Error logging with context
- Storage operation logging

### 4. Production config
- CORS: whitelist frontend domain
- Helmet: security headers
- Compression: gzip responses
- Static serve: built web app from Express in production

### 5. Serve SPA from Express (production)
```typescript
if (env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../web/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../web/dist/index.html'));
  });
}
```

### 6. Docker support
```dockerfile
FROM oven/bun:1 AS builder
WORKDIR /app
COPY . .
RUN bun install --frozen-lockfile
RUN bun run --filter web build
RUN bun run --filter server build

FROM oven/bun:1-slim
WORKDIR /app
COPY --from=builder /app/apps/server/dist ./server
COPY --from=builder /app/apps/web/dist ./web
EXPOSE 3000
CMD ["bun", "run", "server/index.js"]
```

## Verification Plan

### Manual Testing
1. `bun install` at root → all workspace deps resolve
2. `bun run --filter server dev` → Express starts on port 3000
3. `bun run --filter web dev` → Vite starts, file manager loads
4. Register user → login → create project → generate API key
5. Upload file via dashboard → appears in file list
6. Download file → correct content
7. Create folder → navigate → upload inside
8. Thumbnail loads for image files
9. Create share link → open in incognito → download works
10. Use SDK: `new StorageClient({ endpoint, apiKey })` → upload/list/download
11. Switch `STORAGE_DRIVER=minio` → verify same operations work
12. Rate limit: spam login → get 429 after 5 attempts

### Automated Verification
```bash
# Build check
bun run --filter server build
bun run --filter web build
bun run --filter sdk build

# Type check
bun run --filter server tsc --noEmit
bun run --filter web tsc --noEmit
bun run --filter sdk tsc --noEmit
```

## Todo List

- [ ] Global error handler middleware
- [ ] Rate limiting (auth, upload, general)
- [ ] Structured logging with pino
- [ ] CORS whitelist config
- [ ] SPA static serving in production
- [ ] Dockerfile
- [ ] Verify full flow end-to-end
- [ ] Create README.md for project

## Success Criteria

- All errors return consistent JSON format
- Rate limiting active on auth + upload endpoints
- Request logs show method/path/status/duration
- Production build: single `bun run start` serves API + SPA
- Docker image builds and runs
