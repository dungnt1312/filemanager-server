import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { MoreVertical } from 'lucide-react'
import { Button } from './Button'
import { cn } from '@/lib/utils'

export interface ActionMenuItem {
  label: string
  icon?: React.ReactNode
  onClick: () => void
  variant?: 'default' | 'danger'
  disabled?: boolean
  loading?: boolean
  separator?: boolean
}

interface ActionMenuProps {
  items: ActionMenuItem[]
  triggerIcon?: React.ReactNode
  triggerClassName?: string
  /** For context menu: pass position to skip trigger button */
  position?: { x: number; y: number }
  onClose?: () => void
}

export function ActionMenu({ items, triggerIcon, triggerClassName, position, onClose }: ActionMenuProps) {
  const [open, setOpen] = useState(!!position)
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Position for context menu mode
  useEffect(() => {
    if (position) {
      setOpen(true)
      setMenuPos({ top: position.y, left: position.x })
    }
  }, [position])

  // Position for trigger button mode
  const handleTriggerClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setMenuPos({ top: rect.bottom + 4, left: rect.right - 180 })
    }
    setOpen((prev) => !prev)
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) &&
          triggerRef.current && !triggerRef.current.contains(e.target as Node)) {
        setOpen(false)
        onClose?.()
      }
    }
    const handleScroll = () => { setOpen(false); onClose?.() }
    document.addEventListener('mousedown', handleClick)
    window.addEventListener('scroll', handleScroll, true)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('scroll', handleScroll, true)
    }
  }, [open, onClose])

  // Close on Escape
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); onClose?.() } }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [open, onClose])

  const menu = open && createPortal(
    <div
      ref={menuRef}
      className="fixed z-[60] min-w-[180px] bg-bg-surface border border-border rounded-lg shadow-lg py-1 animate-scale-in"
      style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
    >
      {items.map((item, i) => {
        if (item.separator) {
          return <div key={i} className="border-t border-border my-1" />
        }
        return (
          <button
            key={i}
            className={cn(
              'flex items-center gap-2 w-full px-3 py-2 text-sm transition-colors text-left',
              item.disabled || item.loading
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-pointer',
              item.variant === 'danger'
                ? 'text-error hover:bg-error/10'
                : 'text-fg hover:bg-bg-surface-hover'
            )}
            onClick={(e) => {
              e.stopPropagation()
              if (!item.disabled && !item.loading) {
                item.onClick()
                setOpen(false)
                onClose?.()
              }
            }}
          >
            {item.icon && <span className="shrink-0">{item.icon}</span>}
            <span>{item.loading ? 'Loading...' : item.label}</span>
          </button>
        )
      })}
    </div>,
    document.body
  )

  return (
    <>
      {!position && (
        <Button
          ref={triggerRef}
          variant="ghost"
          size="icon"
          className={cn('h-8 w-8', triggerClassName)}
          onClick={handleTriggerClick}
          aria-label="Actions"
        >
          {triggerIcon || <MoreVertical size={16} />}
        </Button>
      )}
      {menu}
    </>
  )
}
