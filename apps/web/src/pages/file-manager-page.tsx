import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  useFiles, useFolderTree, useDeleteFile, useBulkDeleteFiles, useCreateFolder,
} from '@/hooks/use-files'
import { useFileManagerStore, type FileInfo } from '@/stores/file-manager-store'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageTransition } from '@/components/ui/PageTransition'
import { ContextMenu, type ContextMenuTarget } from '@/components/ui/ContextMenu'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { fileTypeIcon } from '@/components/file-manager-utils'
import UploadPanel from '@/components/upload-panel'
import FilePreviewModal from '@/components/file-preview-modal'
import {
  FolderOpen, FolderPlus, FolderUp, Edit, Trash2, Download,
  ChevronRight, Home, RefreshCw, Settings, FilePlus2,
} from 'lucide-react'
import { cn, formatBytes, formatRelativeTime } from '@/lib/utils'
import api from '@/lib/api-client'

type SortKey = 'name' | 'size' | 'date'

function SortHeader({ label, sortKey, activeKey, onSort }: {
  label: string; sortKey: SortKey; activeKey: SortKey; onSort: (k: SortKey) => void
}) {
  return (
    <button onClick={() => onSort(sortKey)} className="text-xs font-semibold uppercase tracking-wide text-fg-muted hover:text-fg">
      {label} {activeKey === sortKey ? '↕' : ''}
    </button>
  )
}

export default function FileManagerPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  const {
    currentPath, setPath, setProjectId,
    selectedFiles, toggleSelect, clearSelection, selectAll,
    sortBy, setSortBy,
  } = useFileManagerStore()

  const { data: filesData, isLoading, refetch } = useFiles()
  const { data: folderTree } = useFolderTree()
  const deleteFile = useDeleteFile()
  const bulkDelete = useBulkDeleteFiles()
  const createFolder = useCreateFolder()

  const [showNewFolder, setShowNewFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')
  const [previewFile, setPreviewFile] = useState<FileInfo | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; ids: string[]; name?: string }>({ open: false, ids: [] })
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; target: ContextMenuTarget; file: FileInfo } | null>(null)

  useEffect(() => {
    if (projectId) setProjectId(projectId)
  }, [projectId, setProjectId])

  const handleContextMenu = useCallback((e: React.MouseEvent, file: FileInfo) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({
      x: e.clientX, y: e.clientY,
      target: { id: file.id, name: file.name, isDir: file.isDirectory },
      file,
    })
  }, [])

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFolderName.trim()) return
    try {
      await createFolder.mutateAsync({ path: currentPath, name: newFolderName.trim() })
      toast('Folder created', 'success')
      setShowNewFolder(false)
      setNewFolderName('')
    } catch {
      toast('Failed to create folder', 'error')
    }
  }

  const handleDelete = async (ids: string[]) => {
    try {
      if (ids.length === 1) await deleteFile.mutateAsync(ids[0])
      else await bulkDelete.mutateAsync(ids)
      toast(`Deleted ${ids.length} item(s)`, 'success')
      clearSelection()
    } catch {
      toast('Delete failed', 'error')
    }
    setDeleteConfirm({ open: false, ids: [] })
  }

  const handleFileClick = (file: FileInfo) => {
    if (file.isDirectory) {
      const newPath = currentPath === '/' ? file.name : `${currentPath}/${file.name}`
      setPath(newPath)
    }
  }

  const handleFileOpen = (file: FileInfo) => {
    if (file.isDirectory) {
      handleFileClick(file)
    } else {
      setPreviewFile(file)
    }
  }

  const handleDownload = async (file: FileInfo) => {
    try {
      const res = await api.get(`/files/${file.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      toast('Download failed', 'error')
    }
  }

  const navigateUp = () => {
    if (currentPath === '/') return
    const parts = currentPath.split('/')
    parts.pop()
    setPath(parts.join('/') || '/')
  }

  const breadcrumbs = currentPath === '/'
    ? [{ label: 'Root', path: '/' }]
    : [
        { label: 'Root', path: '/' },
        ...currentPath.split('/').filter(Boolean).map((part, i, arr) => ({
          label: part,
          path: arr.slice(0, i + 1).join('/'),
        })),
      ]

  const canNavigateUp = currentPath !== '/'

  // Folder tree renderer
  const renderTree = (node: any, depth = 0): React.ReactNode => {
    if (!node) return null
    const isActive = currentPath === node.path || (node.path === '/' && currentPath === '/')
    return (
      <div key={node.path || node.id}>
        <button
          className={cn(
            'flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-sm transition-colors',
            isActive ? 'bg-accent/10 text-accent font-medium' : 'text-fg-muted hover:bg-bg-surface-hover hover:text-fg'
          )}
          style={{ paddingLeft: `${8 + depth * 16}px` }}
          onClick={() => setPath(node.path)}
        >
          <FolderOpen size={14} className="shrink-0" />
          <span className="truncate">{node.name || '/'}</span>
        </button>
        {node.children?.map((child: any) => renderTree(child, depth + 1))}
      </div>
    )
  }

  const rows = filesData?.data || []

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Header
        title="File Manager"
        actions={
          <Button variant="ghost" size="sm" onClick={() => navigate(`/projects/${projectId}/settings`)}>
            <Settings size={14} /> Settings
          </Button>
        }
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar — Folder Tree */}
        <aside className="hidden md:flex flex-col w-52 border-r border-border bg-bg shrink-0 overflow-hidden">
          <div className="px-3 py-2 text-xs font-semibold text-fg-muted uppercase tracking-wider">
            Folders
          </div>
          <div className="flex-1 overflow-y-auto scrollbar-thin px-2 pb-2 space-y-0.5">
            {folderTree ? renderTree(folderTree) : (
              <button
                className={cn(
                  'flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-sm',
                  currentPath === '/' ? 'bg-accent/10 text-accent' : 'text-fg-muted hover:bg-bg-surface-hover'
                )}
                onClick={() => setPath('/')}
              >
                <Home size={14} /> <span>/</span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Content — Table Card */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden p-3 md:p-4">
          <div className="overflow-hidden rounded-xl border border-border bg-bg-surface flex-1 flex flex-col">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
              {/* Breadcrumb */}
              <div className="flex items-center gap-0.5 text-xs text-fg-muted truncate min-w-0 flex-1">
                {breadcrumbs.map((crumb, i) => (
                  <span key={crumb.path} className="flex items-center gap-0.5 shrink-0">
                    {i > 0 && <ChevronRight size={10} className="text-fg-muted/40" />}
                    <button
                      className={cn(
                        'rounded px-1 py-0.5 transition-colors whitespace-nowrap',
                        i === breadcrumbs.length - 1
                          ? 'text-fg font-medium'
                          : 'text-fg-muted hover:text-fg hover:bg-bg-surface-hover'
                      )}
                      onClick={() => setPath(crumb.path)}
                    >
                      {crumb.label}
                    </button>
                  </span>
                ))}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  onClick={navigateUp}
                  disabled={!canNavigateUp}
                  className="rounded p-1.5 text-fg-secondary hover:bg-bg-surface-hover hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
                  title="Parent directory"
                >
                  <FolderUp size={14} />
                </button>
                <button
                  onClick={() => setShowNewFolder(true)}
                  className="rounded p-1.5 text-fg-secondary hover:bg-bg-surface-hover hover:text-fg"
                  title="New folder"
                >
                  <FolderPlus size={14} />
                </button>
                <UploadPanel />
                <button
                  onClick={() => refetch()}
                  className="rounded p-1.5 text-fg-secondary hover:bg-bg-surface-hover hover:text-fg"
                  title="Refresh"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>

            {/* Bulk action bar */}
            {selectedFiles.size > 0 && (
              <div className="flex items-center gap-3 px-3 py-1.5 bg-accent/5 border-b border-accent/20 text-xs">
                <span className="text-accent font-medium">{selectedFiles.size} selected</span>
                <button onClick={clearSelection} className="text-fg-muted hover:text-fg">Clear</button>
                <button
                  onClick={() => setDeleteConfirm({ open: true, ids: [...selectedFiles] })}
                  className="text-red-400 hover:text-red-300"
                >
                  Delete selected
                </button>
              </div>
            )}

            {/* Table */}
            <div className="flex-1 overflow-y-auto scrollbar-thin">
              {isLoading ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <Skeleton className="h-4 w-4" />
                      <Skeleton className="h-4 flex-1" />
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-24" />
                    </div>
                  ))}
                </div>
              ) : rows.length === 0 ? (
                <EmptyState
                  icon={FolderOpen}
                  title="Empty folder"
                  description="Drop files here or click Upload to add files."
                />
              ) : (
                <>
                  {/* Column headers */}
                  <div className="grid grid-cols-[minmax(200px,2.5fr)_0.8fr_1fr_80px] gap-2 border-b border-border bg-bg px-3 py-2 sticky top-0 z-10">
                    <SortHeader label="Name" sortKey="name" activeKey={sortBy} onSort={setSortBy} />
                    <SortHeader label="Size" sortKey="size" activeKey={sortBy} onSort={setSortBy} />
                    <SortHeader label="Modified" sortKey="date" activeKey={sortBy} onSort={setSortBy} />
                    <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Actions</span>
                  </div>

                  {/* Rows */}
                  {rows.map((file: FileInfo) => {
                    const selected = selectedFiles.has(file.id)
                    return (
                      <div
                        key={file.id}
                        role="button"
                        tabIndex={0}
                        aria-selected={selected}
                        onClick={(e) => onSelect(file, e)}
                        onDoubleClick={() => handleFileOpen(file)}
                        onContextMenu={(e) => handleContextMenu(e, file)}
                        className={`grid cursor-default grid-cols-[minmax(200px,2.5fr)_0.8fr_1fr_80px] gap-2 border-b border-border/50 px-3 py-2.5 text-sm ${selected ? 'bg-accent/10' : 'hover:bg-bg-surface-hover'}`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {fileTypeIcon(file.name, file.isDirectory)}
                          <span className="truncate text-fg">{file.name}</span>
                        </div>
                        <div className="truncate text-fg-secondary text-xs self-center">
                          {file.isDirectory ? '—' : formatBytes(file.size)}
                        </div>
                        <div className="truncate text-fg-secondary text-xs self-center">
                          {formatRelativeTime(file.updatedAt)}
                        </div>
                        <div className="flex items-center gap-0.5 self-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleFileOpen(file) }}
                            className="rounded p-1 text-fg-secondary hover:bg-bg hover:text-fg"
                            title={file.isDirectory ? 'Open folder' : 'Open file'}
                          >
                            <FolderOpen size={13} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); /* TODO: rename */ }}
                            className="rounded p-1 text-fg-secondary hover:bg-bg hover:text-fg"
                            title="Rename"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteConfirm({ open: true, ids: [file.id], name: file.name }) }}
                            className="rounded p-1 text-red-400 hover:bg-bg"
                            title="Delete"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </>
              )}
            </div>

            {/* Status bar */}
            <div className="flex items-center justify-between bg-bg px-3 py-2 border-t border-border text-xs text-fg-muted shrink-0">
              <span>{rows.length} items</span>
              <span>{selectedFiles.size > 0 ? `${selectedFiles.size} selected` : 'none selected'}</span>
            </div>
          </div>
        </main>
      </div>

      {/* Context menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          target={contextMenu.target}
          onClose={() => setContextMenu(null)}
          onOpen={() => handleFileOpen(contextMenu.file)}
          onDownload={!contextMenu.file.isDirectory ? () => handleDownload(contextMenu.file) : undefined}
          onDelete={() => setDeleteConfirm({ open: true, ids: [contextMenu.file.id], name: contextMenu.file.name })}
          onRefresh={() => refetch()}
        />
      )}

      {/* New folder dialog */}
      {showNewFolder && (
        <Modal title="New Folder" onClose={() => setShowNewFolder(false)} size="sm"
          footer={
            <>
              <Button variant="ghost" size="sm" onClick={() => setShowNewFolder(false)}>Cancel</Button>
              <Button size="sm" onClick={handleCreateFolder} loading={createFolder.isPending}>Create</Button>
            </>
          }
        >
          <form onSubmit={handleCreateFolder}>
            <Input
              autoFocus
              label="Folder name"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="my-folder"
            />
          </form>
        </Modal>
      )}

      {/* Preview modal */}
      {previewFile && <FilePreviewModal file={previewFile} onClose={() => setPreviewFile(null)} />}

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteConfirm.open}
        title={deleteConfirm.name ? `Delete "${deleteConfirm.name}"?` : `Delete ${deleteConfirm.ids.length} item(s)?`}
        description="This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => handleDelete(deleteConfirm.ids)}
        onCancel={() => setDeleteConfirm({ open: false, ids: [] })}
      />
    </div>
  )
}

/** Handle row click — single click selects, with Ctrl/Shift support */
function onSelect(file: FileInfo, e: React.MouseEvent) {
  // Use store directly since this is called from render
  const store = useFileManagerStore.getState()
  if (e.metaKey || e.ctrlKey) {
    store.toggleSelect(file.id)
  } else {
    // Simple click — select only this file
    store.clearSelection()
    store.toggleSelect(file.id)
  }
}
