import { motion, useReducedMotion } from 'framer-motion'

const COLORS = ['bar-success', 'bar-warning', 'bar-danger', 'bar-sky', 'confetti-check-particles-color-3']

/** Pieces fan out from the check mark, then fall. */
const PIECES = Array.from({ length: 44 }, (_, i) => {
  const angle = (i / 44) * Math.PI * 2
  const reach = 0.55 + ((i * 7) % 10) / 20
  const x = Math.cos(angle) * 210 * reach
  const y = Math.sin(angle) * 95 * reach - 20
  return {
    x: [0, x, x * 1.15],
    y: [0, y, y + 190],
    rotate: [0, (i % 2 ? 1 : -1) * 200, (i % 2 ? 1 : -1) * 480],
    color: COLORS[i % COLORS.length],
    round: i % 3 === 0,
    duration: 1.8 + (i % 5) * 0.2,
  }
})

// Seconds from one burst to the next; longer than the slowest piece
const BURST_EVERY = 2.8

/**
 * Falling confetti over the nearest positioned parent. Nothing is shown when motion is reduced.
 * `loop` keeps bursting, in two overlapping waves so it never pauses, until it is removed.
 */
export function ConfettiBurst({ loop = false }) {
  const shouldReduceMotion = useReducedMotion()
  if (shouldReduceMotion) return null
  return (
    <div className="confetti-burst" aria-hidden="true">
      {(loop ? [0, BURST_EVERY / 2] : [0]).map((wait) =>
        PIECES.map((piece, i) => (
          <motion.span
            key={`${wait}-${i}`}
            className={`confetti-burst-piece ${piece.round ? 'confetti-burst-piece-round' : ''} ${piece.color}`}
            initial={{ opacity: 0 }}
            animate={{ x: piece.x, y: piece.y, rotate: piece.rotate, opacity: [1, 1, 0] }}
            transition={{
              duration: piece.duration,
              delay: 0.25 + wait,
              times: [0, 0.3, 1],
              ease: ['easeOut', 'easeIn'],
              repeat: loop ? Infinity : 0,
              repeatDelay: BURST_EVERY - piece.duration,
            }}
          />
        ))
      )}
    </div>
  )
}
