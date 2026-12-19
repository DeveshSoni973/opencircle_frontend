/**
 * Floating toast notification stack driven by the Zustand store for success,
 * info, and error feedback across the app.
 */
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useAppStore } from '@/lib/store'

export function Toasts() {
  const toasts = useAppStore((s) => s.toasts)
  const dismissToast = useAppStore((s) => s.dismissToast)

  if (toasts.length === 0) return null

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? AlertCircle
              : Info
        const iconColor =
          toast.variant === 'success'
            ? 'text-emerald-500'
            : toast.variant === 'error'
              ? 'text-red-500'
              : 'text-accent'

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-bg-elevated border border-border px-3.5 py-2.5 text-sm text-text-primary animate-bubble-in"
            style={{ boxShadow: 'var(--shadow-popover)' }}
          >
            <Icon className={`h-4 w-4 shrink-0 ${iconColor}`} />
            <span className="flex-1 min-w-0 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded text-text-muted hover:text-text-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
