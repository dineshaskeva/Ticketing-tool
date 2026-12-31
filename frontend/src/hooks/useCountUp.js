import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'

/**
 * Smoothly animate a number from 0 to `target` over `duration` ms (default 800ms).
 * Respects prefers-reduced-motion.
 */
export function useCountUp(target, duration = 800) {
  const shouldReduceMotion = useReducedMotion()
  const numericTarget = Number(target) || 0
  const [value, setValue] = useState(shouldReduceMotion ? numericTarget : 0)

  useEffect(() => {
    if (shouldReduceMotion) {
      setValue(numericTarget)
      return
    }

    let rafId = null
    const startTime = performance.now()

    const tick = (now) => {
      const elapsed = now - startTime
      const progress = Math.min(1, elapsed / duration)
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(numericTarget * eased))
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [numericTarget, duration, shouldReduceMotion])

  return value
}
