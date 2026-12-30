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
    <div className={cn('divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white', className)}>
      {items.map((item, idx) => {
        const key = item.key ?? idx
        const isOpen = openKeys.includes(key)
        return (
          <div key={key}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggle(key)}
              className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50/70 transition-colors"
            >
              <span className="text-sm font-medium text-slate-900">{item.title}</span>
              <ChevronDown
                className={cn(
                  'w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200',
                  isOpen && 'rotate-180'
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
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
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
