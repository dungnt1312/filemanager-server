// ContextMenu — right-click context menu for file manager, matching VPS Panel.
// Full keyboard navigation (Arrow up/down, Home/End, Tab/Escape to close).
import { useEffect, useRef, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { FileText, FolderOpen, Pencil, Download, Copy, Trash2, RefreshCw, FilePlus2, FolderPlus } from 'lucide-react'

export interface ContextMenuTarget {
  id: string
  name: string
  isDir: boolean
}

interface ContextMenuProps {
  x: number
  y: number
  target: ContextMenuTarget
  onClose: () => void
  onOpen: () => void
  onDownload?: () => void
  onRename?: () => void
  onCopyPath?: () => void
  onDelete: () => void
  onRefresh?: () => void
  onNewFile?: () => void
  onNewFolder?: () => void
}

function MenuItem({
  icon: Icon,
  label,
  onClick,
  danger = false,
  disabled = false,
}: {
  icon: React.ElementType
  label: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      disabled={disabled}
      role="menuitem"
      onMouseDown={e => e.stopPropagation()}
      onClick={() => { if (!disabled) onClick() }}
      className={`w-full flex items-center gap-2.5 px-3 py-1.5 text-xs text-left transition-colors
        ${disabled
          ? 'cursor-not-allowed text-fg-muted opacity-40'
          : danger
            ? 'cursor-pointer text-red-400 hover:bg-red-500/15'
            : 'cursor-pointer text-fg hover:bg-bg-surface-hover'
        }`}
    >
      <Icon size={13} className="shrink-0" />
      {label}
    </button>
  )
}

function Separator() {
  return <div className="my-1 mx-1 border-t border-border" />
}

export function ContextMenu({
  x, y, target, onClose,
  onOpen, onDownload, onRename, onCopyPath, onDelete,
  onRefresh, onNewFile, onNewFolder,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuPosition, setMenuPosition] = useState({ top: y, left: x })

  const getEnabledItems = useCallback(() => {
    if (!menuRef.current) return []
    return Array.from(menuRef.current.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)'))
  }, [])

  // Dismiss on outside click or Escape
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose()
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKey)
    window.requestAnimationFrame(() => {
      getEnabledItems()[0]?.focus()
    })
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKey)
    }
  }, [onClose, getEnabledItems])

  // Clamp position to viewport
  useEffect(() => {
    const node = menuRef.current
    if (!node) return
    const padding = 8
    const rect = node.getBoundingClientRect()
    const maxLeft = window.innerWidth - rect.width - padding
    const maxTop = window.innerHeight - rect.height - padding
    setMenuPosition({
      left: Math.max(padding, Math.min(x, maxLeft)),
      top: Math.max(padding, Math.min(y, maxTop)),
    })
  }, [x, y])

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = getEnabledItems()
    if (items.length === 0) return
    const currentIndex = Math.max(0, items.findIndex(item => item === document.activeElement))

    if (event.key === 'ArrowDown') { event.preventDefault(); items[(currentIndex + 1) % items.length].focus(); return }
    if (event.key === 'ArrowUp') { event.preventDefault(); items[(currentIndex - 1 + items.length) % items.length].focus(); return }
    if (event.key === 'Home') { event.preventDefault(); items[0].focus(); return }
    if (event.key === 'End') { event.preventDefault(); items[items.length - 1].focus(); return }
    if (event.key === 'Tab') { event.preventDefault(); onClose() }
  }

  const fireAndClose = (fn?: () => void) => () => {
    fn?.()
    onClose()
  }

  return createPortal(
    <div
      ref={menuRef}
      style={{ position: 'fixed', top: menuPosition.top, left: menuPosition.left, zIndex: 9999 }}
      role="menu"
      aria-label={`${target.name} actions`}
      onKeyDown={handleMenuKeyDown}
      className="min-w-[170px] select-none rounded-lg border border-border bg-bg-surface py-1 shadow-2xl"
    >
      {target.isDir ? (
        <>
          <MenuItem icon={FolderOpen} label="Open" onClick={fireAndClose(onOpen)} />
          {onNewFile && <MenuItem icon={FilePlus2} label="New File" onClick={fireAndClose(onNewFile)} />}
          {onNewFolder && <MenuItem icon={FolderPlus} label="New Folder" onClick={fireAndClose(onNewFolder)} />}
          {onRefresh && <MenuItem icon={RefreshCw} label="Refresh" onClick={fireAndClose(onRefresh)} />}
          <Separator />
          {onRename && <MenuItem icon={Pencil} label="Rename" onClick={fireAndClose(onRename)} />}
          {onCopyPath && <MenuItem icon={Copy} label="Copy Path" onClick={fireAndClose(onCopyPath)} />}
          <Separator />
          <MenuItem icon={Trash2} label="Delete" onClick={fireAndClose(onDelete)} danger />
        </>
      ) : (
        <>
          <MenuItem icon={FileText} label="Open" onClick={fireAndClose(onOpen)} />
          {onDownload && <MenuItem icon={Download} label="Download" onClick={fireAndClose(onDownload)} />}
          <Separator />
          {onRename && <MenuItem icon={Pencil} label="Rename" onClick={fireAndClose(onRename)} />}
          {onCopyPath && <MenuItem icon={Copy} label="Copy Path" onClick={fireAndClose(onCopyPath)} />}
          <Separator />
          <MenuItem icon={Trash2} label="Delete" onClick={fireAndClose(onDelete)} danger />
        </>
      )}
    </div>,
    document.body
  )
}
