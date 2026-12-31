import { Modal } from '@/components/elements/Modal'
import { PRIORITY_LABELS } from '@/services/ticketService'
import { Button } from '@/components/elements/Button'
import { Textarea } from '@/components/elements/Textarea'

export function ChangePriorityModal({
  currentPriority,
  pendingPriority,
  setPendingPriority,
  reason,
  setReason,
  handleConfirm,
}) {
  return (
    <Modal
      open={Boolean(pendingPriority)}
      onClose={() => setPendingPriority(null)}
      title="Change Ticket Priority"
      description={`Updating priority from ${PRIORITY_LABELS[currentPriority]} to ${
        PRIORITY_LABELS[pendingPriority] || ''
      } resets SLA and notifies the customer.`}
      footer={
        <>
          <Button variant="secondary" onClick={() => setPendingPriority(null)}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>Confirm Priority Change</Button>
        </>
      }
    >
      <Textarea
        label="Reason (optional)"
        placeholder="e.g., Customer escalated production impact during call..."
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={3}
      />
    </Modal>
  )
}
