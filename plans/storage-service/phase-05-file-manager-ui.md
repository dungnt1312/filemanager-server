# Phase 5: File Manager UI

## Priority: P1 — Core deliverable
## Status: Pending
## Effort: 10h

## Overview

Build full-featured file manager SPA with React + Vite + TypeScript. Features: tree sidebar, file grid/list view, preview panel, drag & drop, multi-select, bulk actions, upload progress.

## Key Insights

- SVAR React File Manager (MIT) provides great base components for tree nav, list/grid views
- If SVAR doesn't fit, build custom using `@tanstack/react-table` for list view + custom tree
- Use `@tanstack/react-query` for API state management — caching, optimistic updates
- React Router v7 for navigation between dashboard/login/file manager

## Related Code Files

- [NEW] `apps/web/src/main.tsx` — app entry with router
- [NEW] `apps/web/src/App.tsx` — root layout
- [NEW] `apps/web/src/pages/login-page.tsx`
- [NEW] `apps/web/src/pages/dashboard-page.tsx` — project list
- [NEW] `apps/web/src/pages/file-manager-page.tsx` — main file manager
- [NEW] `apps/web/src/components/layout/app-layout.tsx` — sidebar + header
- [NEW] `apps/web/src/components/layout/app-header.tsx`
- [NEW] `apps/web/src/components/file-manager/file-tree.tsx` — folder tree sidebar
- [NEW] `apps/web/src/components/file-manager/file-list.tsx` — grid/list view
- [NEW] `apps/web/src/components/file-manager/file-preview.tsx` — preview panel
- [NEW] `apps/web/src/components/file-manager/file-toolbar.tsx` — actions bar
- [NEW] `apps/web/src/components/file-manager/upload-dialog.tsx` — upload with progress
- [NEW] `apps/web/src/components/file-manager/file-context-menu.tsx`
- [NEW] `apps/web/src/components/file-manager/breadcrumb-nav.tsx`
- [NEW] `apps/web/src/components/shared/modal.tsx`
- [NEW] `apps/web/src/components/shared/dropdown-menu.tsx`
- [NEW] `apps/web/src/hooks/use-api.ts` — fetch wrapper with auth
- [NEW] `apps/web/src/hooks/use-files.ts` — react-query file operations
- [NEW] `apps/web/src/hooks/use-auth.ts` — auth state + token management
- [NEW] `apps/web/src/stores/file-manager-store.ts` — zustand state
- [NEW] `apps/web/src/lib/api-client.ts` — axios/fetch client config
- [NEW] `apps/web/src/styles/index.css` — global styles + design tokens

## Architecture

### Page Layout (File Manager)
```
┌─────────────────────────────────────────────────────────────────┐
│ [Logo]  Storage Manager    [Project Dropdown]  [User ▼] [Logout]│
├────────────┬────────────────────────────────────────────────────┤
│            │ [← Back] / images / photos          [⬆Upload] [⋮]  │
│ 📁 root    ├────────────────────────────────────────────────────┤
│  📁 images │ ☐ Name            Size    Modified   Actions       │
│   📁 photos│ ——————————————————————————————————————————————————  │
│  📁 docs   │ 📄 readme.md      2.1KB   2h ago     [⋮]          │
│  📁 backup │ 🖼️ hero.png       450KB   1d ago     [⋮]          │
│            │ 📦 archive.zip    12MB    3d ago     [⋮]          │
│            │                                                    │
│            │ [Selected: 2]  [Delete] [Move] [Download]          │
├────────────┴────────────────────────────────────────────────────┤
│ 3 files, 14.5MB total                  [Grid ☷] [List ≡]       │
└─────────────────────────────────────────────────────────────────┘
```

### State Management (Zustand)
```typescript
interface FileManagerState {
  currentPath: string;
  selectedFiles: Set<string>;
  viewMode: 'grid' | 'list';
  sortBy: 'name' | 'size' | 'date';
  sortOrder: 'asc' | 'desc';
  previewFile: FileInfo | null;
  // Actions
  setPath: (path: string) => void;
  toggleSelect: (fileId: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setViewMode: (mode: 'grid' | 'list') => void;
  setPreviewFile: (file: FileInfo | null) => void;
}
```

## Implementation Steps

### 1. Install deps
```bash
cd apps/web
bun add react-router-dom @tanstack/react-query zustand axios
bun add -d @types/react @types/react-dom
```

### 2. Setup API client (`src/lib/api-client.ts`)
- Axios instance with base URL from env
- Interceptors: attach JWT token, handle 401 → redirect login
- Token storage in localStorage

### 3. Auth hook + Login page
- `useAuth()` — login, logout, token refresh, user state
- Login page with email/password form
- Protected route wrapper

### 4. Dashboard page
- List user's projects as cards
- Create new project modal
- Click project → navigate to file manager

### 5. File Manager components (core)
Build each component independently:

**FileTree** — recursive folder tree in sidebar
- Fetch folder tree from API
- Click folder → navigate + update file list
- Right-click → context menu (rename, delete, new folder)

**FileList** — main content area
- Grid view: thumbnail cards with filename
- List view: table with columns (name, size, modified, actions)
- Multi-select with Ctrl/Shift click
- Sortable columns

**FileToolbar** — top actions bar
- Breadcrumb navigation (clickable path segments)
- Upload button → open upload dialog
- New folder button
- View mode toggle (grid/list)
- Search input

**FilePreview** — slide-in panel
- Image: render thumbnail/full image
- Video: embedded player
- Text/Code: syntax highlighted preview
- PDF: embed viewer
- Other: file info + download button

**UploadDialog** — modal with drag & drop
- Drag & drop zone
- File picker
- Progress bar per file
- Cancel individual uploads
- Show success/error per file

**FileContextMenu** — right-click menu
- Download, Rename, Move, Copy, Delete
- Share (create share link)
- Properties (show metadata)

### 6. Drag & drop (file moving)
- Drag files from list to folder tree
- Drop = move file to target folder
- Visual feedback (highlight drop target)

### 7. Design system
Use CSS variables for theming:
```css
:root {
  --bg-primary: #0f0f12;
  --bg-secondary: #1a1a24;
  --bg-hover: #252530;
  --text-primary: #e8e8ed;
  --text-secondary: #8888a0;
  --accent: #6366f1;       /* Indigo */
  --accent-hover: #818cf8;
  --border: #2a2a3a;
  --danger: #ef4444;
  --success: #22c55e;
  --radius: 8px;
  --font: 'Inter', system-ui, sans-serif;
}
```

Dark mode by default, sleek modern UI with subtle animations.

## Todo List

- [ ] Install deps (react-router, react-query, zustand, axios)
- [ ] API client with auth interceptors
- [ ] Auth hook + Login page
- [ ] Dashboard page (project list + create)
- [ ] App layout (header + sidebar)
- [ ] FileTree component
- [ ] FileList component (grid + list views)
- [ ] FileToolbar (breadcrumb, upload, search)
- [ ] UploadDialog with drag & drop + progress
- [ ] FilePreview panel
- [ ] FileContextMenu
- [ ] Drag & drop file moving
- [ ] Multi-select + bulk actions bar
- [ ] Design tokens + dark theme
- [ ] Responsive layout

## Success Criteria

- Login → see projects → open file manager → browse files
- Upload files with drag & drop, see progress bars
- Switch between grid/list view
- Navigate folder tree, breadcrumb clickable
- Preview images/text files inline
- Multi-select → bulk delete/download
- Right-click context menu works
- Dark theme, smooth animations, professional look

## Risk Assessment

| Risk | Impact | Mitigation |
|---|---|---|
| SVAR component doesn't fit | Medium | Designed component-agnostic; can build custom |
| Preview for large files | Low | Lazy load, limit preview size |
| Upload memory (large files) | Medium | Use FormData + XMLHttpRequest for progress |
