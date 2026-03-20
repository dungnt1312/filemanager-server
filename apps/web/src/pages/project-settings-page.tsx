import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useUpdateProject, useTestStorage } from '@/hooks/use-files'
import api from '@/lib/api-client'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageTransition } from '@/components/ui/PageTransition'
import { Loading } from '@/components/ui/Loading'
import { useToast } from '@/components/ui/Toast'
import { ArrowLeft, Save, Trash2, Plug, FolderOpen } from 'lucide-react'
import { cn, formatBytes } from '@/lib/utils'

const DRIVER_OPTIONS = [
  { value: 'local', label: 'Local', desc: 'Server disk', icon: '💾' },
  { value: 's3', label: 'AWS S3', desc: 'Amazon S3', icon: '☁️' },
  { value: 'minio', label: 'MinIO', desc: 'S3-compatible', icon: '🗄️' },
  { value: 'ftp', label: 'FTP', desc: 'FTP server', icon: '📡' },
  { value: 'sftp', label: 'SFTP', desc: 'SSH file transfer', icon: '🔒' },
]

interface ProjectData {
  id: string; name: string; slug: string; description: string | null
  storageQuota: number; storageUsed: number; storageDriver: string
  storageBucket: string | null; storageRegion: string | null
  storageEndpoint: string | null; storageAccessKey: string | null
  storageSecretKey: string | null
  storageHost: string | null; storagePort: number | null
  storageUsername: string | null; storagePassword: string | null
  storageRootDir: string | null; storageSecure: boolean | null
  storagePrivateKey: string | null
  createdAt: string; updatedAt: string
}

export default function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const navigate = useNavigate()
  const updateProject = useUpdateProject()
  const testStorage = useTestStorage()
  const { toast } = useToast()

  const [project, setProject] = useState<ProjectData | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [storageQuota, setStorageQuota] = useState(0)
  const [driver, setDriver] = useState('local')
  const [bucket, setBucket] = useState('')
  const [region, setRegion] = useState('')
  const [endpoint, setEndpoint] = useState('')
  const [accessKey, setAccessKey] = useState('')
  const [secretKey, setSecretKey] = useState('')
  // FTP/SFTP state
  const [ftpHost, setFtpHost] = useState('')
  const [ftpPort, setFtpPort] = useState(21)
  const [ftpUsername, setFtpUsername] = useState('')
  const [ftpPassword, setFtpPassword] = useState('')
  const [ftpRootDir, setFtpRootDir] = useState('')
  const [ftpSecure, setFtpSecure] = useState(false)
  const [sftpPrivateKey, setSftpPrivateKey] = useState('')

  useEffect(() => {
    if (!projectId) return
    setLoading(true)
    api.get('/projects')
      .then((res) => {
        const p = res.data.projects?.find((p: any) => p.id === projectId)
        if (p) {
          setProject(p); setName(p.name); setDescription(p.description || '')
          setStorageQuota(p.storageQuota || 0); setDriver(p.storageDriver || 'local')
          setBucket(p.storageBucket || ''); setRegion(p.storageRegion || '')
          setEndpoint(p.storageEndpoint || ''); setAccessKey(''); setSecretKey('')
          setFtpHost(p.storageHost || ''); setFtpPort(p.storagePort || 21)
          setFtpUsername(p.storageUsername || ''); setFtpPassword('')
          setFtpRootDir(p.storageRootDir || ''); setFtpSecure(p.storageSecure || false)
          setSftpPrivateKey('')
        }
      })
      .finally(() => setLoading(false))
  }, [projectId])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!projectId) return
    setSaving(true)
    try {
      const payload: Record<string, any> = { name, description: description || undefined, storageDriver: driver }
      if (storageQuota > 0) payload.storageQuota = storageQuota
      if (driver !== 'local') {
        if (driver === 's3' || driver === 'minio') {
          if (bucket) payload.storageBucket = bucket
          if (region) payload.storageRegion = region
          if (driver === 'minio' && endpoint) payload.storageEndpoint = endpoint
          if (accessKey) payload.storageAccessKey = accessKey
          if (secretKey) payload.storageSecretKey = secretKey
        }
        if (driver === 'ftp' || driver === 'sftp') {
          payload.storageHost = ftpHost
          payload.storagePort = ftpPort
          payload.storageUsername = ftpUsername
          if (ftpPassword) payload.storagePassword = ftpPassword
          if (ftpRootDir) payload.storageRootDir = ftpRootDir
          if (driver === 'ftp') payload.storageSecure = ftpSecure
          if (driver === 'sftp' && sftpPrivateKey) payload.storagePrivateKey = sftpPrivateKey
        }
      }
      const res = await updateProject.mutateAsync({ id: projectId, ...payload })
      setProject(res)
      toast('Settings saved', 'success')
    } catch (err: any) {
      toast(err.response?.data?.error?.message || 'Failed to save', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleTestStorage = async () => {
    if (!projectId) return
    try {
      await testStorage.mutateAsync(projectId)
      toast('Connection successful', 'success')
    } catch (err: any) {
      toast(err.response?.data?.error?.message || 'Connection failed', 'error')
    }
  }

  const handleDelete = async () => {
    if (!projectId) return
    try {
      await api.delete(`/projects/${projectId}`)
      toast('Project deleted', 'success')
      navigate('/')
    } catch (err: any) {
      toast(err.response?.data?.error?.message || 'Failed to delete', 'error')
    }
    setDeleteOpen(false)
  }

  if (loading) return <Loading message="Loading project..." />
  if (!project) return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-center">
        <p className="text-fg-muted mb-4">Project not found</p>
        <Button onClick={() => navigate('/')}>Back to Dashboard</Button>
      </div>
    </div>
  )

  const usagePercent = project.storageQuota > 0
    ? Math.min(100, (project.storageUsed / project.storageQuota) * 100)
    : 0

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Header
        title="Project Settings"
        description={project.name}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate(`/projects/${projectId}/files`)}>
              <FolderOpen size={14} /> Files
            </Button>
            <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
              <ArrowLeft size={14} /> Back
            </Button>
          </div>
        }
      />

      <PageTransition className="flex-1 overflow-y-auto p-4 md:p-6">
        <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
          {/* General */}
          <Card>
            <CardHeader>
              <CardTitle>General</CardTitle>
              <CardDescription>Project name and description</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <Input label="Slug" value={project.slug} disabled />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-fg">Description</label>
                <textarea
                  className="flex w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg resize-none"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Storage Usage */}
          <Card>
            <CardHeader>
              <CardTitle>Storage Usage</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-6">
                <div>
                  <p className="text-xs text-fg-muted">Used</p>
                  <p className="text-lg font-semibold text-fg tabular-nums">{formatBytes(project.storageUsed)}</p>
                </div>
                <div>
                  <p className="text-xs text-fg-muted">Quota</p>
                  <p className="text-lg font-semibold text-fg tabular-nums">
                    {project.storageQuota > 0 ? formatBytes(project.storageQuota) : 'Unlimited'}
                  </p>
                </div>
              </div>
              {project.storageQuota > 0 && (
                <div className="h-2 bg-bg-surface-hover rounded-full overflow-hidden">
                  <div
                    className={cn('h-full rounded-full transition-all', usagePercent > 90 ? 'bg-error' : 'bg-accent')}
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              )}
              <Input
                label="Storage Quota (bytes, 0 = unlimited)"
                type="number"
                value={storageQuota}
                onChange={(e) => setStorageQuota(Number(e.target.value))}
              />
            </CardContent>
          </Card>

          {/* Storage Provider */}
          <Card>
            <CardHeader>
              <CardTitle>Storage Provider</CardTitle>
              <CardDescription>Where files are stored</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {DRIVER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDriver(opt.value)}
                    className={cn(
                      'flex flex-col items-center gap-1 p-3 rounded-lg border text-center transition-colors',
                      driver === opt.value
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border hover:border-fg-muted text-fg-muted hover:text-fg'
                    )}
                  >
                    <span className="text-lg">{opt.icon}</span>
                    <span className="text-xs font-medium">{opt.label}</span>
                  </button>
                ))}
              </div>

              {(driver === 's3' || driver === 'minio') && (
                <div className="space-y-3 p-4 rounded-lg border border-border bg-bg/50">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Bucket" value={bucket} onChange={(e) => setBucket(e.target.value)} placeholder="my-bucket" />
                    <Input label="Region" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="us-east-1" />
                  </div>
                  {driver === 'minio' && (
                    <Input label="Endpoint URL" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="http://localhost:9000" />
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Access Key" value={accessKey} onChange={(e) => setAccessKey(e.target.value)} placeholder="Leave blank to keep" />
                    <Input label="Secret Key" type="password" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} placeholder="Leave blank to keep" />
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleTestStorage} loading={testStorage.isPending}>
                    <Plug size={14} /> Test Connection
                  </Button>
                </div>
              )}

              {(driver === 'ftp' || driver === 'sftp') && (
                <div className="space-y-3 p-4 rounded-lg border border-border bg-bg/50">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Host" value={ftpHost} onChange={(e) => setFtpHost(e.target.value)} placeholder="ftp.example.com" required />
                    <Input label="Port" type="number" value={ftpPort} onChange={(e) => setFtpPort(Number(e.target.value))} placeholder={driver === 'sftp' ? '22' : '21'} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="Username" value={ftpUsername} onChange={(e) => setFtpUsername(e.target.value)} placeholder="ftpuser" required />
                    <Input label="Password" type="password" value={ftpPassword} onChange={(e) => setFtpPassword(e.target.value)} placeholder="Leave blank to keep" />
                  </div>
                  <Input label="Root Directory" value={ftpRootDir} onChange={(e) => setFtpRootDir(e.target.value)} placeholder="/var/files (optional)" />
                  {driver === 'ftp' && (
                    <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ftpSecure}
                        onChange={(e) => setFtpSecure(e.target.checked)}
                        className="rounded border-border accent-accent"
                      />
                      Use FTPS (Explicit TLS)
                    </label>
                  )}
                  {driver === 'sftp' && (
                    <div className="space-y-1.5">
                      <label className="text-sm font-medium text-fg">Private Key (optional)</label>
                      <textarea
                        className="flex w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-fg font-mono placeholder:text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg resize-none"
                        value={sftpPrivateKey}
                        onChange={(e) => setSftpPrivateKey(e.target.value)}
                        placeholder="Paste private key content (leave blank for password auth)"
                        rows={3}
                      />
                    </div>
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={handleTestStorage} loading={testStorage.isPending}>
                    <Plug size={14} /> Test Connection
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Save */}
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save size={14} /> Save Changes
            </Button>
          </div>

          {/* Danger Zone */}
          <Card className="border-error/30">
            <CardHeader>
              <CardTitle className="text-error">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-fg">Delete this project</p>
                  <p className="text-xs text-fg-muted">All files and data will be permanently removed.</p>
                </div>
                <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 size={14} /> Delete
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Meta */}
          <div className="flex gap-4 text-xs text-fg-muted pb-8">
            <span>ID: <code className="font-mono">{project.id}</code></span>
            <span>Created: {new Date(project.createdAt).toLocaleString()}</span>
          </div>
        </form>
      </PageTransition>

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete "${project.name}"?`}
        description="This action cannot be undone. All files will be permanently deleted."
        confirmLabel="Delete Project"
        variant="destructive"
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  )
}
