import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useCreateProject } from '@/hooks/use-files'
import { useToast } from '@/components/ui/Toast'
import { cn } from '@/lib/utils'

const DRIVERS = [
  { value: 'local', label: 'Local', desc: 'Server disk', icon: '💾' },
  { value: 's3', label: 'AWS S3', desc: 'Amazon S3', icon: '☁️' },
  { value: 'minio', label: 'MinIO', desc: 'S3-compatible', icon: '🗄️' },
  { value: 'ftp', label: 'FTP', desc: 'FTP server', icon: '📡' },
  { value: 'sftp', label: 'SFTP', desc: 'SSH file transfer', icon: '🔒' },
]

interface CreateProjectModalProps {
  open: boolean
  onClose: () => void
}

export default function CreateProjectModal({ open, onClose }: CreateProjectModalProps) {
  const createProject = useCreateProject()
  const { toast } = useToast()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [desc, setDesc] = useState('')
  const [driver, setDriver] = useState('local')
  const [bucket, setBucket] = useState('')
  const [region, setRegion] = useState('us-east-1')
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
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      const payload: any = {
        name, slug, description: desc || undefined,
        storageDriver: driver,
      }

      if (driver === 's3' || driver === 'minio') {
        payload.storageBucket = bucket
        payload.storageRegion = region
        if (driver === 'minio') payload.storageEndpoint = endpoint
        payload.storageAccessKey = accessKey
        payload.storageSecretKey = secretKey
      } else if (driver === 'ftp' || driver === 'sftp') {
        payload.storageHost = ftpHost
        payload.storagePort = ftpPort
        payload.storageUsername = ftpUsername
        if (ftpPassword) payload.storagePassword = ftpPassword
        if (ftpRootDir) payload.storageRootDir = ftpRootDir
        if (driver === 'ftp') payload.storageSecure = ftpSecure
        if (driver === 'sftp' && sftpPrivateKey) payload.storagePrivateKey = sftpPrivateKey
      }

      await createProject.mutateAsync(payload)
      toast('Project created successfully', 'success')
      onClose()
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create project')
    }
  }

  if (!open) return null

  return (
    <Modal
      title="Create Project"
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
          <Button size="sm" onClick={handleSubmit} loading={createProject.isPending}>
            Create Project
          </Button>
        </>
      }
    >
      {error && (
        <div className="text-sm text-error bg-error/10 border border-error/30 rounded-lg px-3 py-2 mb-4">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
            }}
            placeholder="My Project"
            required
          />
          <Input
            label="Slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="my-project"
            required
          />
        </div>
        <Input
          label="Description"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Brief description (optional)"
        />

        {/* Storage Driver */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-fg">Storage Provider</label>
          <div className="grid grid-cols-5 gap-2">
            {DRIVERS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => {
                  setDriver(d.value)
                  if (d.value === 'ftp') setFtpPort(21)
                  if (d.value === 'sftp') setFtpPort(22)
                }}
                className={cn(
                  'flex flex-col items-center gap-1 p-3 rounded-lg border text-center transition-colors',
                  driver === d.value
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-border hover:border-fg-muted text-fg-muted hover:text-fg'
                )}
              >
                <span className="text-lg">{d.icon}</span>
                <span className="text-xs font-medium">{d.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* S3/MinIO config */}
        {(driver === 's3' || driver === 'minio') && (
          <div className="space-y-3 p-4 rounded-lg border border-border bg-bg/50">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Bucket" value={bucket} onChange={(e) => setBucket(e.target.value)} placeholder="my-bucket" required />
              <Input label="Region" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="us-east-1" />
            </div>
            {driver === 'minio' && (
              <Input label="Endpoint URL" value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="http://localhost:9000" required />
            )}
            <div className="grid grid-cols-2 gap-3">
              <Input label="Access Key" value={accessKey} onChange={(e) => setAccessKey(e.target.value)} placeholder="Access key" required />
              <Input label="Secret Key" type="password" value={secretKey} onChange={(e) => setSecretKey(e.target.value)} placeholder="Secret key" required />
            </div>
          </div>
        )}

        {/* FTP/SFTP config */}
        {(driver === 'ftp' || driver === 'sftp') && (
          <div className="space-y-3 p-4 rounded-lg border border-border bg-bg/50">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Host" value={ftpHost} onChange={(e) => setFtpHost(e.target.value)} placeholder="ftp.example.com" required />
              <Input label="Port" type="number" value={ftpPort} onChange={(e) => setFtpPort(Number(e.target.value))} placeholder={driver === 'sftp' ? '22' : '21'} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Username" value={ftpUsername} onChange={(e) => setFtpUsername(e.target.value)} placeholder="ftpuser" required />
              <Input label="Password" type="password" value={ftpPassword} onChange={(e) => setFtpPassword(e.target.value)} placeholder="Password" />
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
          </div>
        )}
      </form>
    </Modal>
  )
}
