import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, FolderOpen, Users, Settings, ChevronLeft, ChevronRight,
  Search, X, type LucideIcon,
} from 'lucide-react'
import { ThemeToggle } from '@/components/ui/ThemeToggle'
import { cn } from '@/lib/utils'

interface NavItem {
  label: string
  icon: LucideIcon
  path: string
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
  { label: 'Projects', icon: FolderOpen, path: '/projects' },
  { label: 'Users', icon: Users, path: '/users', adminOnly: true },
  { label: 'Settings', icon: Settings, path: '/settings' },
]

interface SidebarProps {
  collapsed: boolean
  setCollapsed: (v: boolean) => void
  userRole?: string
}

export function Sidebar({ collapsed, setCollapsed, userRole }: SidebarProps) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  // Close on Escape
  useEffect(() => {
    if (!mobileOpen) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileOpen(false) }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [mobileOpen])

  const filteredItems = navItems.filter(
    (item) => !item.adminOnly || userRole === 'admin'
  )

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    return location.pathname.startsWith(path)
  }

  const content = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn(
        'flex items-center h-14 border-b border-border shrink-0 px-3',
        collapsed ? 'justify-center' : 'gap-2'
      )}>
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <FolderOpen size={16} className="text-white" />
        </div>
        {!collapsed && (
          <span className="text-sm font-semibold text-fg truncate">Storage Manager</span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-2 px-2 space-y-0.5">
        {filteredItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              collapsed && 'justify-center px-0',
              isActive(item.path)
                ? 'bg-accent/10 text-accent'
                : 'text-fg-muted hover:bg-bg-surface-hover hover:text-fg'
            )}
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={18} className="shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn(
        'border-t border-border px-2 py-2 shrink-0 space-y-1',
        collapsed && 'flex flex-col items-center'
      )}>
        <ThemeToggle collapsed={collapsed} />
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn(
            'flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-fg-muted hover:bg-bg-surface-hover hover:text-fg transition-colors w-full',
            collapsed && 'justify-center px-0'
          )}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Collapse</span></>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle button */}
      <button
        className="md:hidden fixed top-3 left-3 z-50 rounded-lg p-2 bg-bg-surface border border-border hover:bg-bg-surface-hover transition-colors"
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <Search size={18} className="text-fg" />
      </button>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-black/60 animate-fade-in" onClick={() => setMobileOpen(false)}>
          <div
            className="w-64 h-full bg-bg-sidebar border-r border-border animate-slide-down"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 p-1.5 rounded-lg hover:bg-bg-surface-hover text-fg-muted"
              onClick={() => setMobileOpen(false)}
            >
              <X size={16} />
            </button>
            {content}
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col bg-bg-sidebar border-r border-border h-screen sticky top-0 transition-all duration-200 ease-out shrink-0',
          collapsed ? 'w-14' : 'w-56'
        )}
      >
        {content}
      </aside>
    </>
  )
}
