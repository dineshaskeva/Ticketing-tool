import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { cn } from '@/utils/helpers/cn'

const SIZE_CLASSES = {
  sm: 'modal-size-sm',
  md: 'modal-size-md',
  lg: 'modal-size-lg',
  xl: 'modal-size-xl',
  '2xl': 'modal-size-2xl',
}

export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  children,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion()
  const panelRef = useRef(null)
  useFocusTrap(panelRef, open)

  useEffect(() => {
    if (!open) return
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div
          className="row p-4 fixed-z-50 justify-center inset-0px"
          role="dialog"
          aria-modal="true"
          aria-label={typeof title === 'string' ? title : 'Modal dialog'}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="modal-backdrop"
          />
          <motion.div
            ref={panelRef}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={cn(
              'modal-box',
              SIZE_CLASSES[size] || SIZE_CLASSES.md,
              className
            )}
          >
            {(title || onClose) && (
              <div className="row-top p-4x6 between gap-4 border-bottom-light modal-bar">
                <div>
                  {title && <h3 className="text-large text-semibold text-strong-2">{title}</h3>}
                  {description && <p className="text-body text-muted mt-0-5">{description}</p>}
                </div>
                {onClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close modal"
                    className="hover-body text-faint p-1 clickable hover-bg-surface-subtle modal-close-modal-button"
                  >
                    <X className="icon-md" />
                  </button>
                )}
              </div>
            )}
            <div className="overflow-y-auto fill-space p-6">{children}</div>
            {footer && (
              <div className="row justify-end keep-size gap-2-5 bg-surface-muted modal-footer-actions">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
