import { useAuth } from '@/hooks/use-auth'
import { LogOut, ChevronDown, User } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface HeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
}

export function Header({ title, description, actions }: HeaderProps) {
  const { user, logout } = useAuth()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!userMenuOpen) return
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [userMenuOpen])

  return (
    <header className="h-14 bg-bg-surface border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
      {/* Left: Title + Description */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-fg truncate">{title}</h1>
          {description && (
            <p className="text-xs text-fg-muted truncate hidden sm:block">{description}</p>
          )}
        </div>
      </div>

      {/* Right: Actions + User menu */}
      <div className="flex items-center gap-2 shrink-0">
        {actions}

        {/* User menu */}
        <div className="relative ml-2" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className={cn(
              'flex items-center gap-1.5 p-1.5 pr-2 rounded-lg hover:bg-bg-surface-hover transition-colors',
              userMenuOpen && 'bg-bg-surface-hover'
            )}
          >
            <div className="w-7 h-7 rounded-full bg-accent/20 flex items-center justify-center">
              <User size={14} className="text-accent" />
            </div>
            <span className="text-sm text-fg hidden sm:inline">{user?.email?.split('@')[0]}</span>
            <ChevronDown size={14} className="text-fg-muted" />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-bg-surface border border-border rounded-lg shadow-lg py-1 z-50 animate-scale-in">
              <div className="px-3 py-2 border-b border-border">
                <p className="text-sm font-medium text-fg truncate">{user?.email}</p>
                <p className="text-xs text-fg-muted capitalize">{user?.role || 'user'}</p>
              </div>
              <button
                onClick={() => { setUserMenuOpen(false); logout() }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-error hover:bg-error/10 transition-colors"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
