import { Badge, Button, Modal, PriorityBadge, SLARing, StatusBadge } from '@/components/elements'

export function TicketPeekModal({ setDrawerTicketId, peekTicket, setPeekTicket }) {
  return (
    <Modal
      open={Boolean(peekTicket)}
      onClose={() => setPeekTicket(null)}
      title={peekTicket ? `${peekTicket.id} — Ticket Peek` : 'Ticket Peek'}
      size="md"
      footer={
        peekTicket && (
          <>
            <Button variant="secondary" onClick={() => setPeekTicket(null)}>
              Close
            </Button>
            <Button
              onClick={() => {
                const id = peekTicket.id
                setPeekTicket(null)
                setDrawerTicketId(id)
              }}
            >
              Open Full Detail
            </Button>
          </>
        )
      }
    >
      {peekTicket && (
        <div className="stack-sm">
          <div className="row wrap-gap-2">
            <StatusBadge status={peekTicket.status} />
            <PriorityBadge priority={peekTicket.priority} />
            {peekTicket.escalated && <Badge tone="rose">Escalated</Badge>}
            <SLARing ticket={peekTicket} size="sm" showLabel />
          </div>
          <h4 className="text-body semibold-ink">{peekTicket.title}</h4>
          <p className="text-small-leading-1-625 text-secondary pre-line">
            {peekTicket.description}
          </p>
        </div>
      )}
    </Modal>
  )
}
