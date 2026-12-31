import {
  Badge,
  Button,
  Form,
  Input,
  Modal,
  PriorityBadge,
  StatusBadge,
} from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { Send } from 'lucide-react'

function formatShortDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function PortalTicketDetailsModal({
  users,
  setDetailTicketId,
  replyText,
  setReplyText,
  detailTicket,
  detailMessages,
  handleSendPublicReply,
  formatShortDateTime,
}) {
  return (
    <Modal
      open={Boolean(detailTicket)}
      onClose={() => setDetailTicketId(null)}
      title={detailTicket ? `${detailTicket.id} — ${detailTicket.title}` : ''}
      description={
        detailTicket
          ? `Raised ${formatShortDate(detailTicket.createdAt)} • ${detailTicket.category}`
          : ''
      }
      size="lg"
    >
      {detailTicket && (
        <div className="stack-md">
          {/* 4-Step Ticket Tracking Stepper (Image 7 style) */}
          {(() => {
            const stepIdx =
              detailTicket.status === 'new'
                ? 0
                : detailTicket.status === 'assigned'
                ? 1
                : ['in_progress', 'on_hold', 'approval', 'jira_dev'].includes(detailTicket.status)
                ? 2
                : 3
            const steps = [
              { num: '01', label: 'Ticket Raised' },
              { num: '02', label: 'Assigned / To Do' },
              { num: '03', label: 'In Progress' },
              { num: '04', label: 'Resolved / Complete' },
            ]
            return (
              <div className="public-support-portal-block-2">
                <div className="row-top between gap-1">
                  {steps.map((st, idx) => {
                    const done = idx <= stepIdx
                    return (
                      <div key={st.num} className="row fill-space column-center anchor">
                        {idx < steps.length - 1 && (
                          <div
                            className={cn(
                              'full-width absolute public-support-portal-layer-2',
                              idx < stepIdx ? 'border-28a735' : 'border-gray-300'
                            )}
                          />
                        )}
                        <div
                          className={cn(
                            'row text-small rounded-full size-8 bold public-support-portal-num-icon-box',
                            done
                              ? 'border-28a735 bg-28a735 on-primary'
                              : 'text-muted border-gray-300 bg-surface'
                          )}
                        >
                          {st.num}
                        </div>
                        <span
                          className={cn(
                            'text-11px text-semibold mt-1-5 leading-1-25',
                            done ? 'text-strong' : 'text-faint'
                          )}
                        >
                          {st.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })()}

          <div className="row wrap-gap-2">
            <StatusBadge status={detailTicket.status} />
            <PriorityBadge priority={detailTicket.priority} />
            {detailTicket.jiraKey && (
              <Badge tone="purple">
                <span className="code-text">{detailTicket.jiraKey}</span>
              </Badge>
            )}
          </div>

          <div className="text-small-leading-1-625 rounded-3-border p-4-bg-surface-muted text-body-2">
            {detailTicket.description}
          </div>

          <div className="overflow-y-auto stack-sm-tight public-support-portal-public-timeline-messages-stack">
            <div className="text-tiny-faint bold caps">
              Public Timeline &amp; Messages
            </div>
            {detailMessages.length === 0 ? (
              <div className="text-small text-muted italic pt-3-pb-3">
                No messages yet. Add a reply below.
              </div>
            ) : (
              detailMessages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'stack-tight text-small rounded-3 p-3 outlined',
                    m.type === 'system'
                      ? 'border-border text-secondary bg-surface-muted'
                      : 'text-title public-support-portal-ask-eva-automation-panel-not-system'
                  )}
                >
                  <div className="row text-10px-muted between">
                    <span className="text-semibold">
                      {m.type === 'system'
                        ? 'AskEva Automation'
                        : users.find((u) => u.id === m.senderId)?.name || 'Customer'}
                    </span>
                    <span>{formatShortDateTime(m.createdAt)}</span>
                  </div>
                  <p>{m.body}</p>
                </div>
              ))
            )}
          </div>

          <Form onSubmit={handleSendPublicReply} className="row pt-2-border-top-light gap-2">
            <Input
              bare
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write a public reply..."
              className="fill-space"
            />
            <Button variant="primary" size="sm" type="submit">
              <Send className="icon-sm" />
              Reply
            </Button>
          </Form>
        </div>
      )}
    </Modal>
  )
}
