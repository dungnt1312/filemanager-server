import { useState, useRef, useEffect } from 'react'
import { useUploadFiles } from '@/hooks/use-files'
import { useFileManagerStore } from '@/stores/file-manager-store'
import { Upload, FolderUp, X, Check, AlertCircle, Minimize2, Maximize2 } from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'

interface UploadItem {
  id: string
  name: string
  size: number
  status: 'pending' | 'uploading' | 'done' | 'error'
  progress: number
  error?: string
}

export default function UploadPanel() {
  const { currentPath } = useFileManagerStore()
  const uploadFiles = useUploadFiles()
  const [items, setItems] = useState<UploadItem[]>([])
  const [minimized, setMinimized] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const folderInputRef = useRef<HTMLInputElement>(null)

  // Clear completed items after 5s
  useEffect(() => {
    const done = items.filter((i) => i.status === 'done')
    if (done.length > 0) {
      const t = setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.status !== 'done'))
      }, 5000)
      return () => clearTimeout(t)
    }
  }, [items])

  const addFiles = async (fileList: FileList | File[], relativePaths?: string[]) => {
    const filesArr = Array.from(fileList)
    if (filesArr.length === 0) return

    const newItems: UploadItem[] = filesArr.map((f, i) => ({
      id: `${Date.now()}-${i}`,
      name: relativePaths?.[i] || f.name,
      size: f.size,
      status: 'uploading' as const,
      progress: 0,
    }))

    setItems((prev) => [...prev, ...newItems])
    setMinimized(false)

    try {
      await uploadFiles.mutateAsync({
        files: filesArr,
        path: currentPath,
        relativePaths,
        onProgress: (pct) => {
          setItems((prev) =>
            prev.map((item) =>
              newItems.find((n) => n.id === item.id)
                ? { ...item, progress: pct, status: pct >= 100 ? 'done' : 'uploading' }
                : item
            )
          )
        },
      })

      setItems((prev) =>
        prev.map((item) =>
          newItems.find((n) => n.id === item.id)
            ? { ...item, progress: 100, status: 'done' }
            : item
        )
      )
    } catch (err: any) {
      setItems((prev) =>
        prev.map((item) =>
          newItems.find((n) => n.id === item.id)
            ? { ...item, status: 'error', error: err.message || 'Upload failed' }
            : item
        )
      )
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  const handleFolderSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArr = Array.from(e.target.files)
      const relativePaths = filesArr.map((f) => (f as any).webkitRelativePath || f.name)
      addFiles(e.target.files, relativePaths)
      e.target.value = ''
    }
  }

  const clearAll = () => setItems([])

  const totalActive = items.filter((i) => i.status === 'uploading' || i.status === 'pending').length
  const totalDone = items.filter((i) => i.status === 'done').length
  const totalError = items.filter((i) => i.status === 'error').length

  return (
    <>
      {/* Hidden inputs */}
      <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileSelect} />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is non-standard
        webkitdirectory=""
        className="hidden"
        onChange={handleFolderSelect}
      />

      {/* Upload buttons — toolbar icon style matching VPS Panel */}
      <button
        onClick={() => fileInputRef.current?.click()}
        className="rounded p-1.5 text-fg-secondary hover:bg-bg-surface-hover hover:text-fg"
        title="Upload files"
      >
        <Upload size={14} />
      </button>
      <button
        onClick={() => folderInputRef.current?.click()}
        className="rounded p-1.5 text-fg-secondary hover:bg-bg-surface-hover hover:text-fg"
        title="Upload folder"
      >
        <FolderUp size={14} />
      </button>

      {/* Floating upload panel */}
      {items.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 w-80 bg-bg-surface border border-border rounded-xl shadow-lg overflow-hidden animate-slide-up">
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-2.5 bg-bg-surface-hover cursor-pointer"
            onClick={() => setMinimized(!minimized)}
          >
            <span className="text-sm font-medium text-fg">
              {totalActive > 0
                ? `Uploading ${totalActive} file(s)...`
                : totalError > 0
                  ? `${totalError} error(s)`
                  : `${totalDone} uploaded`}
            </span>
            <div className="flex items-center gap-1">
              <button
                className="p-1 rounded hover:bg-bg-surface-hover text-fg-muted"
                onClick={(e) => { e.stopPropagation(); setMinimized(!minimized) }}
              >
                {minimized ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
              </button>
              <button
                className="p-1 rounded hover:bg-bg-surface-hover text-fg-muted hover:text-error"
                onClick={(e) => { e.stopPropagation(); clearAll() }}
              >
                <X size={12} />
              </button>
            </div>
          </div>

          {/* Items */}
          {!minimized && (
            <div className="max-h-48 overflow-y-auto scrollbar-thin divide-y divide-border-subtle">
              {items.map((item) => (
                <div key={item.id} className="px-4 py-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-fg truncate flex-1">{item.name}</span>
                    <span className="shrink-0">
                      {item.status === 'uploading' && (
                        <span className="text-xs text-accent tabular-nums">{item.progress}%</span>
                      )}
                      {item.status === 'done' && <Check size={14} className="text-success" />}
                      {item.status === 'error' && <AlertCircle size={14} className="text-error" />}
                    </span>
                  </div>
                  {item.status === 'uploading' && (
                    <div className="mt-1.5 h-1 bg-bg-surface-hover rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                  {item.error && (
                    <p className="text-xs text-error mt-1">{item.error}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}

export { type UploadItem }
