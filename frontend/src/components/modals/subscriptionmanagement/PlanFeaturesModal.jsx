import { Edit3 } from 'lucide-react'
import { Button, Modal, PlanOverview } from '@/components/elements'
import { getPlanStyle } from '@/utils/entities/planStyle'

/** Every feature of one plan. Without `onEdit` it is read-only. */
export function PlanFeaturesModal({ plan, open, onClose, onEdit }) {
  if (!plan) return null
  const { color, icon: PlanIcon } = getPlanStyle(plan.name)

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="2xl"
      className={`plan-features-modal plan-tone-${color}`}
      title={
        <span className="row gap-2">
          <PlanIcon className="icon-lg" aria-hidden="true" />
          {plan.name}
        </span>
      }
      description={plan.tagline}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {onEdit && <Button leftIcon={<Edit3 className="icon-md" />} onClick={onEdit}>Edit Plan</Button>}
        </>
      }
    >
      <PlanOverview plan={plan} showLimits={!onEdit} />
    </Modal>
  )
}
