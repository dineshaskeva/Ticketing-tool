import { Button, Modal, PriorityBadge, SLARing, StatusBadge } from '@/components/elements'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export function KanbanPeekModal({ onSelectTicket, messages, peekTicket, setPeekTicket }) {
  return (
    <Modal
      open={Boolean(peekTicket)}
      onClose={() => setPeekTicket(null)}
      title={peekTicket ? `${peekTicket.id} — Quick Peek` : 'Ticket Peek'}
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
                onSelectTicket?.(id)
              }}
            >
              Open Full Detail
            </Button>
          </>
        )
      }
    >
      {peekTicket && (
        <div className="stack-md">
          <div className="row wrap-gap-2">
            <StatusBadge status={peekTicket.status} />
            <PriorityBadge priority={peekTicket.priority} />
            <SLARing ticket={peekTicket} size="sm" showLabel />
          </div>
          <div>
            <h4 className="text-body semibold-ink">{peekTicket.title}</h4>
            <p className="text-small-leading-1-625 text-secondary mt-1-5 pre-line">
              {peekTicket.description}
            </p>
          </div>
          {peekTicket.product && (
            <div className="text-small text-muted gap-3 wrap flex">
              <span>Product: <strong className="text-ink">{peekTicket.product}</strong></span>
              {peekTicket.version && <span>v{peekTicket.version}</span>}
              {peekTicket.environment && <span>Env: {peekTicket.environment}</span>}
            </div>
          )}
          <div className="field-stack rounded-3-border p-3-bg-surface-muted">
            <div className="text-11px text-muted text-semibold caps">
              Latest Public Update
            </div>
            {(() => {
              const latest = messages
                .filter((m) => m.ticketId === peekTicket.id && m.type !== 'internal')
                .slice(-1)[0]
              return latest ? (
                <p className="text-small text-body-2">
                  {latest.body}{' '}
                  <span className="text-faint">({formatRelativeTime(latest.createdAt)})</span>
                </p>
              ) : (
                <p className="text-small text-faint">No public messages yet.</p>
              )
            })()}
          </div>
        </div>
      )}
    </Modal>
  )
}
