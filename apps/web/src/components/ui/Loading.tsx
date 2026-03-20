import { Loader2 } from 'lucide-react'

export function Loading({ message }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-accent" />
      {message && <p className="text-sm text-fg-muted">{message}</p>}
    </div>
  )
}
