import { useNavigate } from 'react-router-dom'
import { useProjects } from '@/hooks/use-files'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageTransition } from '@/components/ui/PageTransition'
import { StatsCardSkeleton } from '@/components/ui/Skeleton'
import { Header } from '@/components/layout/Header'
import { FolderOpen, HardDrive, Plus, Settings, Database } from 'lucide-react'
import { formatBytes } from '@/lib/utils'
import { useState } from 'react'
import CreateProjectModal from '@/components/create-project-modal'

export default function DashboardPage() {
  const { data: projects, isLoading } = useProjects()
  const navigate = useNavigate()
  const [showCreate, setShowCreate] = useState(false)

  const totalStorage = projects?.reduce((sum: number, p: any) => sum + (p.storageUsed || 0), 0) || 0
  const totalProjects = projects?.length || 0

  const driverBadgeVariant = (d: string) => {
    switch (d) {
      case 's3': return 'default' as const
      case 'minio': return 'warning' as const
      default: return 'secondary' as const
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <Header
        title="Dashboard"
        description="Overview of your storage projects"
        actions={
          <Button size="sm" onClick={() => setShowCreate(true)}>
            <Plus size={16} />
            New Project
          </Button>
        }
      />

      <PageTransition className="flex-1 overflow-y-auto p-4 md:p-6">
        <div className="space-y-6 max-w-6xl">
          {/* Stats */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatsCardSkeleton />
              <StatsCardSkeleton />
              <StatsCardSkeleton />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-accent/10">
                      <FolderOpen size={20} className="text-accent" />
                    </div>
                    <div>
                      <p className="text-xs text-fg-muted">Total Projects</p>
                      <p className="text-2xl font-semibold text-fg tabular-nums">{totalProjects}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-success/10">
                      <HardDrive size={20} className="text-success" />
                    </div>
                    <div>
                      <p className="text-xs text-fg-muted">Storage Used</p>
                      <p className="text-2xl font-semibold text-fg tabular-nums">{formatBytes(totalStorage)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-warning/10">
                      <Database size={20} className="text-warning" />
                    </div>
                    <div>
                      <p className="text-xs text-fg-muted">Database</p>
                      <p className="text-lg font-semibold text-fg">SQLite</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Projects Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-fg">Projects</h2>
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <StatsCardSkeleton key={i} />
                ))}
              </div>
            ) : !projects?.length ? (
              <EmptyState
                icon={FolderOpen}
                title="No projects yet"
                description="Create your first project to start managing files."
                action={{ label: 'Create Project', onClick: () => setShowCreate(true) }}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map((project: any) => (
                  <Card
                    key={project.id}
                    className="cursor-pointer hover:border-accent/50 transition-colors group"
                    onClick={() => navigate(`/projects/${project.id}/files`)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="p-2 rounded-lg bg-bg-surface-hover group-hover:bg-accent/10 transition-colors">
                          <FolderOpen size={20} className="text-fg-muted group-hover:text-accent transition-colors" />
                        </div>
                        <Badge variant={driverBadgeVariant(project.storageDriver)}>
                          {project.storageDriver}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-semibold text-fg mb-1 truncate">{project.name}</h3>
                      {project.description && (
                        <p className="text-xs text-fg-muted mb-3 line-clamp-2">{project.description}</p>
                      )}
                      <div className="flex items-center justify-between text-xs text-fg-muted">
                        <span className="tabular-nums">{formatBytes(project.storageUsed)} used</span>
                        <button
                          className="text-fg-muted hover:text-fg transition-colors p-1 rounded"
                          onClick={(e) => { e.stopPropagation(); navigate(`/projects/${project.id}/settings`) }}
                          title="Settings"
                        >
                          <Settings size={14} />
                        </button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </PageTransition>

      {showCreate && <CreateProjectModal open={showCreate} onClose={() => setShowCreate(false)} />}
    </div>
  )
}
