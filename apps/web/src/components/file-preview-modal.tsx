import { useState, useCallback, useEffect } from 'react'
import type { FileInfo } from '@/stores/file-manager-store'
import FileEditor from './file-editor'
import api from '@/lib/api-client'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Download, Edit, Eye, Loader2, Image as ImageIcon } from 'lucide-react'
import { formatBytes } from '@/lib/utils'

interface Props {
  file: FileInfo
  onClose: () => void
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif'])
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']
const AUDIO_TYPES = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3', 'audio/flac', 'audio/aac']
const PDF_TYPES = ['application/pdf']
const EDITABLE_EXTS = new Set([
  'txt', 'md', 'json', 'js', 'ts', 'jsx', 'tsx', 'css', 'html', 'htm',
  'xml', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'env', 'sh', 'bash',
  'py', 'rb', 'go', 'rs', 'java', 'kt', 'c', 'cpp', 'h', 'hpp', 'cs',
  'sql', 'graphql', 'svelte', 'vue', 'php', 'lua', 'r', 'swift',
  'gitignore', 'dockerignore', 'dockerfile', 'makefile', 'log', 'csv',
])

function getExt(name: string): string {
  return name.split('.').pop()?.toLowerCase() || ''
}

type PreviewType = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'none'

function detectPreviewType(file: FileInfo): PreviewType {
  const mime = file.mimeType || ''
  const ext = getExt(file.name)
  if (IMAGE_EXTS.has(ext) || mime.startsWith('image/')) return 'image'
  if (VIDEO_TYPES.includes(mime)) return 'video'
  if (AUDIO_TYPES.includes(mime)) return 'audio'
  if (PDF_TYPES.includes(mime)) return 'pdf'
  if (EDITABLE_EXTS.has(ext) || mime.startsWith('text/')) return 'text'
  return 'none'
}

export default function FilePreviewModal({ file, onClose }: Props) {
  const [mode, setMode] = useState<'preview' | 'edit'>('preview')
  const previewType = detectPreviewType(file)

  const handleDownload = useCallback(async () => {
    try {
      const res = await api.get(`/files/${file.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = file.name
      a.click()
      URL.revokeObjectURL(url)
    } catch { /* handle */ }
  }, [file])

  const footer = (
    <div className="flex items-center gap-2">
      {previewType === 'text' && mode === 'preview' && (
        <Button variant="ghost" size="sm" onClick={() => setMode('edit')}>
          <Edit size={14} /> Edit
        </Button>
      )}
      {mode === 'edit' && (
        <Button variant="ghost" size="sm" onClick={() => setMode('preview')}>
          <Eye size={14} /> Preview
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={handleDownload}>
        <Download size={14} /> Download
      </Button>
    </div>
  )

  return (
    <Modal title={`Preview: ${file.name}`} onClose={onClose} size="xl" footer={footer}>
      <div className="flex flex-col h-[70vh] gap-3">
        {/* File path info bar */}
        <div className="rounded border border-border bg-bg px-3 py-2 font-mono text-xs text-fg-muted">
          {file.path} · {formatBytes(file.size)} · {file.mimeType || 'Unknown type'}
        </div>

        {/* Preview content */}
        <div className="flex flex-1 items-center justify-center rounded border border-border bg-bg-surface p-3 min-h-0 overflow-auto">
          {mode === 'edit' ? (
            <div className="w-full h-full">
              <FileEditor fileId={file.id} fileName={file.name} onClose={() => setMode('preview')} />
            </div>
          ) : previewType === 'image' ? (
            <ImagePreview fileId={file.id} fileName={file.name} />
          ) : previewType === 'video' ? (
            <video controls autoPlay className="max-w-full max-h-full rounded" src={`/api/files/${file.id}/preview`} />
          ) : previewType === 'audio' ? (
            <div className="flex flex-col items-center gap-4">
              <div className="text-5xl">🎵</div>
              <h3 className="text-fg font-medium">{file.name}</h3>
              <audio controls autoPlay src={`/api/files/${file.id}/preview`} />
            </div>
          ) : previewType === 'pdf' ? (
            <iframe className="w-full h-full rounded" src={`/api/files/${file.id}/preview`} title={file.name} />
          ) : previewType === 'text' ? (
            <TextPreview fileId={file.id} />
          ) : (
            <div className="inline-flex items-center gap-2 text-fg-muted">
              <ImageIcon size={16} /> No preview available for this file type
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}

/** Image preview — loads as blob to avoid auth issues */
function ImagePreview({ fileId, fileName }: { fileId: string; fileName: string }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    let objUrl: string | null = null

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await api.get(`/files/${fileId}/download`, { responseType: 'blob' })
        objUrl = URL.createObjectURL(res.data)
        if (active) setBlobUrl(objUrl)
      } catch (e: any) {
        if (active) setError(e.response?.data?.error?.message || 'Failed to load image')
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
      if (objUrl) URL.revokeObjectURL(objUrl)
    }
  }, [fileId])

  if (loading) return <div className="inline-flex items-center gap-2 text-fg-muted"><Loader2 size={16} className="animate-spin" /> Loading image...</div>
  if (error) return <div className="text-sm text-red-400">{error}</div>
  if (blobUrl) return <img src={blobUrl} alt={fileName} className="max-h-full max-w-full object-contain" />
  return <div className="text-fg-muted">No preview</div>
}

/** Text preview — reads via API content endpoint */
function TextPreview({ fileId }: { fileId: string }) {
  const [content, setContent] = useState<string | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/files/${fileId}/content`)
      .then((res) => setContent(res.data.content))
      .catch((err) => setError(err.response?.data?.error?.message || 'Failed to load'))
  }, [fileId])

  if (error) return <div className="text-sm text-red-400">{error}</div>
  if (content === null) return <div className="inline-flex items-center gap-2 text-fg-muted"><Loader2 size={16} className="animate-spin" /> Loading content...</div>

  return (
    <pre className="text-sm text-fg font-mono overflow-auto max-h-full w-full p-2">
      <code>{content}</code>
    </pre>
  )
}
