---
title: "Multi-Provider Storage Service with File Manager"
description: "Centralized storage service supporting local/MinIO/S3 with file manager UI, SDK client, JWT + API key auth"
status: pending
priority: P1
effort: 40h
tags: [backend, frontend, api, auth, infra, feature]
created: 2026-03-20
---

# Multi-Provider Storage Service with File Manager

## Overview

Build a centralized storage service (Express.js + TypeScript + Bun) supporting local filesystem, MinIO, and AWS S3 via FlyDrive abstraction. Includes full-featured file manager SPA (React + Vite), JWT auth for dashboard users, API key auth for external projects, and an npm SDK client package.

## Architecture

```
┌── apps/web (React SPA) ──► REST API ──► apps/server (Express.js) ──► FlyDrive ──► Local/MinIO/S3
│                                              │
│                                         SQLite + Drizzle
│
└── packages/sdk (npm client) ──► REST API ──► apps/server
```

## Phases

| # | Phase | Status | Effort | Link |
|---|-------|--------|--------|------|
| 1 | Project Setup & Config | Pending | 3h | [phase-01](./phase-01-project-setup.md) |
| 2 | Database & Storage Layer | Pending | 6h | [phase-02](./phase-02-database-storage.md) |
| 3 | Auth System | Pending | 5h | [phase-03](./phase-03-auth-system.md) |
| 4 | File & Folder API | Pending | 8h | [phase-04](./phase-04-file-folder-api.md) |
| 5 | File Manager UI | Pending | 10h | [phase-05](./phase-05-file-manager-ui.md) |
| 6 | Sharing & Advanced Features | Pending | 4h | [phase-06](./phase-06-sharing-advanced.md) |
| 7 | SDK Client Package | Pending | 3h | [phase-07](./phase-07-sdk-client.md) |
| 8 | Testing & Polish | Pending | 3h | [phase-08](./phase-08-testing-polish.md) |

## Dependencies

- **Bun** runtime (v1.0+)
- **FlyDrive** — storage abstraction (S3 + FS drivers)
- **Drizzle ORM** — SQLite database
- **sharp** — image processing (thumbnails)
- **jsonwebtoken** — JWT auth
- **React 19 + Vite** — file manager SPA
