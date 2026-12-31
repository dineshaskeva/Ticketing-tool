import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'

const TYPE_META = {
  success: {
    icon: CheckCircle2,
    iconColor: 'toast-container-success-icon-color',
    barColor: 'bar-success',
    ring: 'toast-container-success-ring',
  },
  error: {
    icon: AlertCircle,
    iconColor: 'text-danger',
    barColor: 'bar-danger',
    ring: 'toast-container-error-ring',
  },
  info: {
    icon: Info,
    iconColor: 'text-primary',
    barColor: 'toast-container-info-bar-color',
    ring: 'edge-default',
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
      className={`toast-container-message-box ${meta.ring} toast-container-message-block`}
      role="status"
    >
      <div className="toast-container-message-row">
        <Icon className={`toast-container-icon ${meta.iconColor}`} />
        <div className="fill-shrink">
          <p className="toast-container-title-text">{toast.title}</p>
          {toast.message && (
            <p className="toast-container-message-text">{toast.message}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="toast-container-dismiss-notification-button"
        >
          <X className="icon-sm" />
        </button>
      </div>
      {toast.duration > 0 && (
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: durationSec, ease: 'linear' }}
          style={{ transformOrigin: 'left' }}
          className={`toast-container-block ${meta.barColor}`}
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
      className="toast-container-column"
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
