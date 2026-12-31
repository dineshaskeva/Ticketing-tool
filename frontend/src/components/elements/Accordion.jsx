import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Accordion({ items = [], allowMultiple = false, className = '' }) {
  const [openKeys, setOpenKeys] = useState(() => (items[0] ? [items[0].key || 0] : []))
  const shouldReduceMotion = useReducedMotion()

  const toggle = (key) => {
    setOpenKeys((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key)
      return allowMultiple ? [...prev, key] : [key]
    })
  }

  return (
    <div className={cn('accordion-box', className)}>
      {items.map((item, idx) => {
        const key = item.key ?? idx
        const isOpen = openKeys.includes(key)
        return (
          <div key={key}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(key)}
              className="row hover-bg-surface-muted-70 between gap-4 full-width accordion-toggle-button"
            >
              <span className="text-body medium text-strong-2">{item.title}</span>
              <ChevronDown
                className={cn(
                  'icon-md text-muted keep-size transition-timing-function-cubic-bezier0-4x0x0-2x1 accordion-chevron-down-icon',
                  isOpen && 'flipped'
                )}
              />
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={shouldReduceMotion ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="accordion-content-block"
                >
                  <div className="leading-1-625 text-secondary pb-4 text-body-3 accordion-content-text">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )
      })}
    </div>
  )
}
