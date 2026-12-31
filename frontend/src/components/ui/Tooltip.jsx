import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/utils/helpers/cn'

export function Tooltip({ content, children, position = 'top', className = '' }) {
  const [visible, setVisible] = useState(false)

  if (!content) return children

  const posClasses = {
    top: 'tooltip-pos-top',
    bottom: 'tooltip-pos-bottom',
    left: 'tooltip-pos-left',
    right: 'tooltip-pos-right',
  }

  return (
    <span
      className={cn('tooltip-label', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            role="tooltip"
            className={cn(
              'tooltip-content-label',
              posClasses[position] || posClasses.top
            )}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
