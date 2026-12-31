import { Button, Modal, PriorityBadge, StatusBadge } from '@/components/elements'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export function AssignedTicketsModal({
  assignedTicketsUser,
  setAssignedTicketsUser,
  setActiveTicketId,
  getWorkloadStats,
}) {
  return (
    <Modal
      open={Boolean(assignedTicketsUser)}
      onClose={() => setAssignedTicketsUser(null)}
      title={assignedTicketsUser ? `Open Tickets — ${assignedTicketsUser.name}` : 'Assigned Tickets'}
      size="lg"
    >
      {assignedTicketsUser && (() => {
        const openList = getWorkloadStats(assignedTicketsUser.id).openTickets
        if (openList.length === 0) {
          return <p className="text-body text-muted pt-4 pb-4">No open tickets assigned to {assignedTicketsUser.name}.</p>
        }
        return (
          <div className="stack-xs overflow-y-auto admin-team-stack">
            {openList.map((t) => (
              <Button
                key={t.id}
                variant="plain"
                onClick={() => {
                  setAssignedTicketsUser(null)
                  setActiveTicketId(t.id)
                }}
                className="row rounded-3-border between gap-3 full-width admin-team-active-ticket-id-button"
              >
                <div className="can-shrink">
                  <div className="text-small ellipsis text-semibold text-strong-2">
                    {t.ticketNumber || t.id} · {t.subject}
                  </div>
                  <div className="text-11px text-muted">
                    {t.customerName || 'Customer'} • Updated {formatRelativeTime(t.updatedAt || t.createdAt)}
                  </div>
                </div>
                <div className="row gap-1-5 keep-size">
                  <PriorityBadge priority={t.priority} />
                  <StatusBadge status={t.status} />
                </div>
              </Button>
            ))}
          </div>
        )
      })()}
    </Modal>
  )
}
