import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api-client';
import { useFileManagerStore, type FileInfo } from '../stores/file-manager-store';

interface PaginatedFiles {
  data: FileInfo[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

/** Fetch files for current path/project */
export function useFiles() {
  const { currentProjectId, currentPath, sortBy, sortOrder } = useFileManagerStore();

  return useQuery<PaginatedFiles>({
    queryKey: ['files', currentProjectId, currentPath, sortBy, sortOrder],
    queryFn: async () => {
      const res = await api.get('/files', {
        params: { path: currentPath, sort: sortBy, order: sortOrder, limit: 100 },
      });
      return res.data;
    },
    enabled: !!currentProjectId,
  });
}

/** Fetch folder tree */
export function useFolderTree() {
  const { currentProjectId } = useFileManagerStore();

  return useQuery({
    queryKey: ['folder-tree', currentProjectId],
    queryFn: async () => {
      const res = await api.get('/folders/tree');
      return res.data.tree;
    },
    enabled: !!currentProjectId,
  });
}

/** Upload files with progress tracking */
export function useUploadFiles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      files,
      path,
      relativePaths,
      onProgress,
    }: {
      files: File[];
      path: string;
      relativePaths?: string[];
      onProgress?: (pct: number) => void;
    }) => {
      const formData = new FormData();
      formData.append('path', path);
      files.forEach((f) => formData.append('files', f));
      if (relativePaths?.length) {
        formData.append('relativePaths', JSON.stringify(relativePaths));
      }

      const res = await api.post('/files/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300_000, // 5min for large uploads
        onUploadProgress: (e) => {
          if (e.total && onProgress) {
            onProgress(Math.round((e.loaded / e.total) * 100));
          }
        },
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['folder-tree'] });
    },
  });
}

/** Delete file */
export function useDeleteFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fileId: string) => {
      const res = await api.delete(`/files/${fileId}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['folder-tree'] });
    },
  });
}

/** Bulk delete files */
export function useBulkDeleteFiles() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await api.post('/files/bulk-delete', { ids });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['folder-tree'] });
    },
  });
}

/** Create folder */
export function useCreateFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ path, name }: { path: string; name: string }) => {
      const res = await api.post('/folders', { path, name });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['folder-tree'] });
    },
  });
}

/** Rename/move file */
export function useRenameFile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fileId, newPath }: { fileId: string; newPath: string }) => {
      const res = await api.patch(`/files/${fileId}`, { newPath });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['folder-tree'] });
    },
  });
}

/** Fetch file text content for editing */
export function useFileContent(fileId: string | null) {
  return useQuery<{ file: FileInfo; content: string }>({
    queryKey: ['file-content', fileId],
    queryFn: async () => {
      const res = await api.get(`/files/${fileId}/content`);
      return res.data;
    },
    enabled: !!fileId,
    staleTime: 0, // always refetch
  });
}

/** Save file content */
export function useSaveFileContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fileId, content }: { fileId: string; content: string }) => {
      const res = await api.put(`/files/${fileId}/content`, { content });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] });
      queryClient.invalidateQueries({ queryKey: ['file-content'] });
    },
  });
}

/** Fetch projects */
export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const res = await api.get('/projects');
      return res.data.projects;
    },
  });
}

/** Create project */
export function useCreateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      name: string;
      slug: string;
      description?: string;
      storageDriver?: string;
      storageBucket?: string;
      storageRegion?: string;
      storageEndpoint?: string;
      storageAccessKey?: string;
      storageSecretKey?: string;
    }) => {
      const res = await api.post('/projects', data);
      return res.data.project;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/** Update project */
export function useUpdateProject() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; [key: string]: any }) => {
      const res = await api.patch(`/projects/${id}`, data);
      return res.data.project;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

/** Test project storage connection */
export function useTestStorage() {
  return useMutation({
    mutationFn: async (projectId: string) => {
      const res = await api.post(`/projects/${projectId}/test-storage`);
      return res.data;
    },
  });
}
