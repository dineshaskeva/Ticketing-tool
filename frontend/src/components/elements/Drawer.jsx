import { useEffect, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useFocusTrap } from '@/hooks/useFocusTrap'
import { cn } from '@/utils/helpers/cn'

const SIZE_CLASSES = {
  sm: 'drawer-size-sm',
  md: 'drawer-size-md',
  lg: 'drawer-size-lg',
  xl: 'drawer-size-xl',
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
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
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = prevOverflow
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="justify-end fixed-z-50 inset-0px-flex" role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : 'Panel'}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="drawer-close-backdrop"
          />
          <motion.div
            ref={panelRef}
            initial={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { x: '100%' }}
            transition={
              shouldReduceMotion
                ? { duration: 0.15 }
                : { type: 'spring', stiffness: 300, damping: 30 }
            }
            className={cn(
              'drawer-header-right-column',
              SIZE_CLASSES[size] || SIZE_CLASSES.md,
              className
            )}
          >
            <div className="row-top border-bottom p-4x6 between gap-4 drawer-header-right-bar">
              <div className="fill-shrink">
                {typeof title === 'string' ? (
                  <h2 className="text-xl ellipsis text-semibold text-strong-2">{title}</h2>
                ) : (
                  title
                )}
                {subtitle && <div className="text-body text-muted mt-0-5">{subtitle}</div>}
              </div>
              <div className="row no-shrink-gap-2">
                {headerRight}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="p-1-5-rounded-2 hover-body text-faint hover-bg-surface-subtle smooth"
                >
                  <X className="icon-lg" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto fill-space p-6">{children}</div>

            {footer && (
              <div className="row justify-end p-4x6 gap-3 bg-surface-muted drawer-footer-actions">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
