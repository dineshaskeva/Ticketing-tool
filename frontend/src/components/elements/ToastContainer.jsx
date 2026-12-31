import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { removeToast } from '@/redux/slices/toastsSlice'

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
      <div className="row-top gap-3 p-3-5">
        <Icon className={`toast-container-icon ${meta.iconColor}`} />
        <div className="fill-shrink">
          <p className="text-semibold text-strong-2 text-body-3 toast-container-title-text">{toast.title}</p>
          {toast.message && (
            <p className="text-small-leading-1-625 mt-0-5-secondary">{toast.message}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="text-faint p-1 hover-bg-surface-subtle rounded-1-5 toast-container-dismiss-notification-button"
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
  const dispatch = useDispatch()
  const toasts = useSelector((s) => s.toasts.toasts)

  return (
    <div
      className="stack-column pointer-events-none gap-2-5 toast-container-column"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={(...args) => dispatch(removeToast(...args))} />
        ))}
      </AnimatePresence>
    </div>
  )
}
