// Modal.tsx — shared dialog wrapper, matching VPS Panel pattern exactly.
// Closes on Escape key; backdrop click does NOT close to prevent accidental dismissal.
import { useEffect } from 'react'
import { X } from 'lucide-react'

interface Props {
  title: string
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  noPadding?: boolean
}

const sizeClasses: Record<NonNullable<Props['size']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export function Modal({ title, onClose, children, footer, size = 'lg', noPadding = false }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div
        className={`bg-bg-surface border border-border rounded-xl w-full ${sizeClasses[size]} max-h-[90vh] flex flex-col shadow-2xl`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h3 className="font-semibold text-fg text-base">{title}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded text-fg-secondary hover:text-fg hover:bg-bg-surface-hover transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className={`flex-1 min-h-0 flex flex-col overflow-y-auto ${noPadding ? '' : 'p-5'}`}>
          {children}
        </div>

        {/* Footer (optional) */}
        {footer && (
          <div className="flex justify-end gap-2 px-5 py-4 border-t border-border shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
