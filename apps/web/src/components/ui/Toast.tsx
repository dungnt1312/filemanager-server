import { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import { cn } from '@/lib/utils'

type ToastVariant = 'success' | 'error' | 'warning' | 'info'

interface ToastData {
  id: string
  message: string
  variant: ToastVariant
}

interface ToastContextValue {
  toast: (message: string, variant?: ToastVariant) => void
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} })

export function useToast() {
  return useContext(ToastContext)
}

const variantConfig: Record<ToastVariant, { icon: React.ReactNode; borderClass: string }> = {
  success: { icon: <CheckCircle size={16} className="shrink-0 text-success" />, borderClass: 'border-success/50' },
  error: { icon: <XCircle size={16} className="shrink-0 text-error" />, borderClass: 'border-error/50' },
  warning: { icon: <AlertTriangle size={16} className="shrink-0 text-warning" />, borderClass: 'border-warning/50' },
  info: { icon: <Info size={16} className="shrink-0 text-accent" />, borderClass: 'border-accent/50' },
}

function ToastItem({ data, onDismiss }: { data: ToastData; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const showTimer = setTimeout(() => setVisible(true), 10)
    timerRef.current = setTimeout(() => {
      setVisible(false)
      setTimeout(() => onDismiss(data.id), 200)
    }, 4000)
    return () => { clearTimeout(showTimer); clearTimeout(timerRef.current) }
  }, [data.id, onDismiss])

  const config = variantConfig[data.variant]

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-lg border bg-bg-surface shadow-lg transition-all duration-200',
        config.borderClass,
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
      )}
    >
      {config.icon}
      <span className="text-sm text-fg flex-1">{data.message}</span>
      <button
        onClick={() => { setVisible(false); setTimeout(() => onDismiss(data.id), 200) }}
        className="text-fg-muted hover:text-fg transition-colors shrink-0"
      >
        <X size={14} />
      </button>
    </div>
  )
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
    setToasts((prev) => [...prev, { id, message, variant }])
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem data={t} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
