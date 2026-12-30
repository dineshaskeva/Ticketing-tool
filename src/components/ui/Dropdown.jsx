import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/utils/helpers/cn'

export function Dropdown({ trigger, items = [], align = 'right', className = '' }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false })
  const containerRef = useRef(null)
  const menuRef = useRef(null)

  const updatePosition = useCallback(() => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const menuWidth = menuRef.current?.offsetWidth || 215
    const menuHeight = menuRef.current?.offsetHeight || Math.min(items.length * 40 + 16, 320)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const pad = 8

    let left = align === 'left' ? rect.left : rect.right - menuWidth
    if (left + menuWidth > vw - pad) left = vw - menuWidth - pad
    if (left < pad) left = pad

    const spaceBelow = vh - rect.bottom - pad
    const spaceAbove = rect.top - pad
    const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow
    const top = openUp
      ? Math.max(pad, rect.top - menuHeight - 6)
      : Math.min(vh - menuHeight - pad, rect.bottom + 6)

    setCoords({ top, left, openUp })
  }, [align, items.length])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const handleClick = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        (!menuRef.current || !menuRef.current.contains(e.target))
      ) {
        setOpen(false)
      }
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    const handleReposition = () => updatePosition()

    document.addEventListener('mousedown', handleClick)
    window.addEventListener('keydown', handleKey)
    window.addEventListener('scroll', handleReposition, true)
    window.addEventListener('resize', handleReposition)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      window.removeEventListener('keydown', handleKey)
      window.removeEventListener('scroll', handleReposition, true)
      window.removeEventListener('resize', handleReposition)
    }
  }, [open, updatePosition])

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className={cn('relative inline-block', className)}
    >
      <div
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        {trigger}
      </div>
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                initial={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: coords.openUp ? 4 : -4, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                style={{
                  position: 'fixed',
                  top: `${coords.top}px`,
                  left: `${coords.left}px`,
                }}
                onClick={(e) => e.stopPropagation()}
                className="z-[90] min-w-[215px] rounded-xl bg-white border border-slate-200 shadow-lg py-1.5"
                role="menu"
              >
                {items.map((item, idx) =>
                  item.divider ? (
                    <div key={`div-${idx}`} className="my-1 border-t border-slate-100" />
                  ) : item.badge ? (
                    <div
                      key={item.key || item.label || idx}
                      className="px-3.5 py-2 space-y-1 text-left"
                    >
                      <div className="text-sm font-semibold text-ink-900 truncate">
                        {item.label}
                      </div>
                      <div>{item.badge}</div>
                    </div>
                  ) : (
                    <button
                      key={item.key || item.label || idx}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      onClick={() => {
                        setOpen(false)
                        item.onClick?.()
                      }}
                      className={cn(
                        'w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-left transition-colors disabled:opacity-60 disabled:cursor-default cursor-pointer',
                        item.danger
                          ? 'text-rose-600 hover:bg-rose-50'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      )}
                    >
                      {item.icon && (
                        <span className="min-w-[16px] h-4 shrink-0 inline-flex items-center justify-center">
                          {item.icon}
                        </span>
                      )}
                      <span className="flex-1 truncate">{item.label}</span>
                    </button>
                  )
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  )
}
