import { Badge, Button, Modal } from '@/components/elements'
import { formatDateTime } from '@/utils/helpers/formatters'

export function TicketSummaryModal({ viewTicket, setViewTicket, getCustomerStatusMeta }) {
  return (
    <Modal
      open={Boolean(viewTicket)}
      onClose={() => setViewTicket(null)}
      title={viewTicket ? `${viewTicket.id} — Ticket Summary` : 'Ticket Summary'}
      size="md"
      footer={
        <Button variant="secondary" onClick={() => setViewTicket(null)}>
          Close
        </Button>
      }
    >
      {viewTicket && (
        <div className="stack-sm text-body">
          <div className="row wrap-gap-2">
            <Badge tone={getCustomerStatusMeta(viewTicket.status).tone} dot>
              {getCustomerStatusMeta(viewTicket.status).label}
            </Badge>
            {viewTicket.department && <Badge tone="slate">{viewTicket.department}</Badge>}
            {viewTicket.category && <Badge tone="slate">{viewTicket.category}</Badge>}
          </div>
          <div className="text-semibold text-strong-2">{viewTicket.title}</div>
          <div className="text-small text-muted">
            Created {formatDateTime(viewTicket.createdAt)}
          </div>
          {viewTicket.description && (
            <p className="text-small-leading-1-625 rounded-2-border bg-surface-muted-body pre-line p-3">
              {viewTicket.description}
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
