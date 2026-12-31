import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PriorityBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dropdown } from '@/components/ui/Dropdown'
import { Modal } from '@/components/ui/Modal'
import { RequirePermission } from '@/components/ui/RequirePermission'
import { Textarea } from '@/components/ui/Textarea'
import { PRIORITIES, PRIORITY_LABELS } from '@/services/ticketService'

export function PriorityDropdown({ currentPriority, onConfirmChange }) {
  const [pendingPriority, setPendingPriority] = useState(null)
  const [reason, setReason] = useState('')

  const items = PRIORITIES.filter((p) => p !== currentPriority).map((p) => ({
    key: p,
    label: `Change to ${PRIORITY_LABELS[p]}`,
    onClick: () => {
      setPendingPriority(p)
      setReason('')
    },
  }))

  const handleConfirm = () => {
    if (!pendingPriority) return
    onConfirmChange?.(pendingPriority, reason)
    setPendingPriority(null)
    setReason('')
  }

  return (
    <RequirePermission permission="ticket.changePriority" fallback={<PriorityBadge priority={currentPriority} />}>
      <Dropdown
        align="left"
        trigger={
          <button
            type="button"
            className="priority-dropdown-button"
            title="Change ticket priority"
          >
            <PriorityBadge priority={currentPriority} />
            <ChevronDown className="priority-dropdown-chevron-down-icon" />
          </button>
        }
        items={items}
      />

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
    </RequirePermission>
  )
}
