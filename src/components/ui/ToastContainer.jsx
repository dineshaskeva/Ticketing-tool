import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'

const TYPE_META = {
  success: {
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
    barColor: 'bg-emerald-500',
    ring: 'border-emerald-200',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-rose-600',
    barColor: 'bg-rose-500',
    ring: 'border-rose-200',
  },
  info: {
    icon: Info,
    iconColor: 'text-brand-600',
    barColor: 'bg-brand-500',
    ring: 'border-slate-200',
  },
}

export function Toast({ toast, onDismiss }) {
  const shouldReduceMotion = useReducedMotion()
  const meta = TYPE_META[toast.type] || TYPE_META.info
  const Icon = meta.icon
  const durationSec = (toast.duration || 3000) / 1000

  return (
    <motion.div
      layout={!shouldReduceMotion}
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 24, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      className={`relative overflow-hidden w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl border ${meta.ring} shadow-lg pointer-events-auto`}
      role="status"
    >
      <div className="flex items-start gap-3 p-3.5">
        <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${meta.iconColor}`} />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 leading-snug">{toast.title}</p>
          {toast.message && (
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{toast.message}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      {toast.duration > 0 && (
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: durationSec, ease: 'linear' }}
          style={{ transformOrigin: 'left' }}
          className={`h-0.5 w-full ${meta.barColor}`}
        />
      )}
    </motion.div>
  )
}

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts)
  const removeToast = useToastStore((s) => s.removeToast)

  return (
    <div
      className="fixed top-4 right-4 z-[70] flex flex-col gap-2.5 pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={removeToast} />
        ))}
      </AnimatePresence>
    </div>
  )
}
