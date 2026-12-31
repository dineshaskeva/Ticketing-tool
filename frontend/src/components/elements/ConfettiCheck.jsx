import { motion, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'

const PARTICLES = [
  { x: -34, y: -26, color: 'confetti-check-particles-color' },
  { x: 34, y: -24, color: 'bar-success' },
  { x: -40, y: 8, color: 'confetti-check-particles-color-2' },
  { x: 40, y: 10, color: 'bar-sky' },
  { x: -20, y: 34, color: 'confetti-check-particles-color-3' },
  { x: 22, y: 34, color: 'confetti-check-particles-color-4' },
  { x: 0, y: -40, color: 'confetti-check-particles-color-5' },
]

export function ConfettiCheck({ size = 'md' }) {
  const shouldReduceMotion = useReducedMotion()
  const boxClass = size === 'lg' ? 'confetti-check-box-lg' : 'confetti-check-box-not-lg'
  const iconClass = size === 'lg' ? 'confetti-check-icon-lg' : 'icon-xl'

  return (
    <div className="inline-row justify-center anchor">
      {!shouldReduceMotion &&
        PARTICLES.map((p, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 1, x: 0, y: 0, scale: 0.4 }}
            animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
            transition={{ duration: 0.55, delay: 0.08, ease: 'easeOut' }}
            className={`confetti-check-label ${p.color} confetti-check-label-2`}
          />
        ))}
      <motion.div
        initial={shouldReduceMotion ? false : { scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
        className={`${boxClass} confetti-check-box`}
      >
        <Check className={`${iconClass} confetti-check-icon`} />
      </motion.div>
    </div>
  )
}
