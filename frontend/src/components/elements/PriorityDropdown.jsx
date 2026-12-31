import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PriorityBadge } from '@/components/elements/Badge'
import { Button } from '@/components/elements/Button'
import { Dropdown } from '@/components/elements/Dropdown'
import { Modal } from '@/components/elements/Modal'
import { RequirePermission } from '@/components/elements/RequirePermission'
import { Textarea } from '@/components/elements/Textarea'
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
            className="inline-row rounded-full clickable smooth-all gap-1 priority-dropdown-button"
            title="Change ticket priority"
          >
            <PriorityBadge priority={currentPriority} />
            <ChevronDown className="icon-sm text-muted mr-1" />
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
