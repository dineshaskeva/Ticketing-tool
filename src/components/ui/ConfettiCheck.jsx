import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'

const PARTICLES = [
  { x: -34, y: -26, color: 'bg-brand-500' },
  { x: 34, y: -24, color: 'bg-emerald-500' },
  { x: -40, y: 8, color: 'bg-amber-400' },
  { x: 40, y: 10, color: 'bg-sky-500' },
  { x: -20, y: 34, color: 'bg-purple-500' },
  { x: 22, y: 34, color: 'bg-rose-400' },
  { x: 0, y: -40, color: 'bg-emerald-400' },
]

export function ConfettiCheck({ size = 'md' }) {
  const shouldReduceMotion = useReducedMotion()
  const boxClass = size === 'lg' ? 'w-16 h-16' : 'w-12 h-12'
  const iconClass = size === 'lg' ? 'w-8 h-8' : 'w-6 h-6'

  return (
    <div className="relative inline-flex items-center justify-center">
      {!shouldReduceMotion &&
        PARTICLES.map((p, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
            animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
            transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
            className={`absolute w-2 h-2 rounded-full ${p.color} pointer-events-none`}
          />
        ))}
      <motion.div
        initial={shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`${boxClass} rounded-full bg-emerald-100 text-emerald-600 ring-4 ring-emerald-50 flex items-center justify-center`}
      >
        <Check className={`${iconClass} stroke-[2.75]`} />
      </motion.div>
    </div>
  )
}
