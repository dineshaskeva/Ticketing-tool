import { ArrowRight } from 'lucide-react'
import { Button, ConfettiBurst, ConfettiCheck, Modal } from '@/components/elements'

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
