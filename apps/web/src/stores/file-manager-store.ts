import { create } from 'zustand';

export interface FileInfo {
  id: string;
  name: string;
  path: string;
  size: number;
  mimeType: string | null;
  isDirectory: boolean;
  parentPath: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FolderTree {
  id: string;
  name: string;
  path: string;
  children: FolderTree[];
}

interface FileManagerState {
  // Navigation
  currentPath: string;
  currentProjectId: string | null;

  // Selection
  selectedFiles: Set<string>;

  // View
  viewMode: 'grid' | 'list';
  sortBy: 'name' | 'size' | 'date';
  sortOrder: 'asc' | 'desc';

  // Actions
  setPath: (path: string) => void;
  setProjectId: (id: string) => void;
  toggleSelect: (fileId: string) => void;
  selectAll: (fileIds: string[]) => void;
  clearSelection: () => void;
  setViewMode: (mode: 'grid' | 'list') => void;
  setSortBy: (sort: 'name' | 'size' | 'date') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
}

export const useFileManagerStore = create<FileManagerState>((set) => ({
  currentPath: '/',
  currentProjectId: null,
  selectedFiles: new Set<string>(),
  viewMode: 'list',
  sortBy: 'name',
  sortOrder: 'asc',

  setPath: (path) => set({ currentPath: path, selectedFiles: new Set() }),
  setProjectId: (id) => {
    localStorage.setItem('current_project_id', id);
    set({ currentProjectId: id, currentPath: '/', selectedFiles: new Set() });
  },

  toggleSelect: (fileId) =>
    set((state) => {
      const next = new Set(state.selectedFiles);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return { selectedFiles: next };
    }),

  selectAll: (fileIds) => set({ selectedFiles: new Set(fileIds) }),
  clearSelection: () => set({ selectedFiles: new Set() }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setSortBy: (sort) => set({ sortBy: sort }),
  setSortOrder: (order) => set({ sortOrder: order }),
}));
