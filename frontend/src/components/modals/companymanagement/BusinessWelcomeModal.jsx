import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Button, ConfettiCheck, Modal } from '@/components/elements'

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

function ConfettiBurst() {
  const shouldReduceMotion = useReducedMotion()
  if (shouldReduceMotion) return null
  return (
    <div className="business-welcome-confetti" aria-hidden="true">
      {PIECES.map((piece, i) => (
        <motion.span
          key={i}
          className={`business-welcome-piece ${piece.round ? 'business-welcome-piece-round' : ''} ${piece.color}`}
          initial={{ opacity: 0 }}
          animate={{ x: piece.x, y: piece.y, rotate: piece.rotate, opacity: [1, 1, 0] }}
          transition={{ duration: piece.duration, delay: 0.25, times: [0, 0.3, 1], ease: ['easeOut', 'easeIn'] }}
        />
      ))}
    </div>
  )
}

/**
 * Greeting shown after a business is created or a lead is converted.
 * `business` is { businessName, ownerName, planNote }; `message` follows the business name.
 */
export function BusinessWelcomeModal({ business, message, onClose, onView }) {
  return (
    <Modal open={Boolean(business)} onClose={onClose} size="md">
      {business && (
        <div className="business-welcome">
          <ConfettiBurst />
          <ConfettiCheck size="lg" />
          <h2 className="business-welcome-title">Congratulations!</h2>
          <p className="business-welcome-text">
            <strong>{business.businessName}</strong> {message}
          </p>
          <p className="business-welcome-welcome">
            Welcome aboard, {business.ownerName}!
            <br />
            {business.planNote}
          </p>
          <div className="row wrap justify-center gap-2-5 business-welcome-actions">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button rightIcon={<ArrowRight className="icon-md" />} onClick={onView}>
              View Business Owner
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
