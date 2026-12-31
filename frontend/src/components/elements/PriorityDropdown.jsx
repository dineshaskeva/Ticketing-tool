import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { PriorityBadge } from '@/components/elements/Badge'
import { Dropdown } from '@/components/elements/Dropdown'
import { RequirePermission } from '@/components/elements/RequirePermission'
import { PRIORITIES, PRIORITY_LABELS } from '@/services/ticketService'
import { ChangePriorityModal } from '@/components/modals/ticketmanagement/ChangePriorityModal'
import { Button } from '@/components/elements/Button'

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
          <Button
            variant="plain"
            className="inline-row rounded-full clickable smooth-all gap-1 priority-dropdown-button"
            title="Change ticket priority"
          >
            <PriorityBadge priority={currentPriority} />
            <ChevronDown className="icon-sm text-muted mr-1" />
          </Button>
        }
        items={items}
      />

      <ChangePriorityModal
        currentPriority={currentPriority}
        pendingPriority={pendingPriority}
        setPendingPriority={setPendingPriority}
        reason={reason}
        setReason={setReason}
        handleConfirm={handleConfirm}
      />
    </RequirePermission>
  )
}
