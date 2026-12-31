import { Button, Form, Input, Modal } from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { CheckCircle2, FileText, MessageSquare, RotateCcw, Send, Star } from 'lucide-react'
import { getSupportLifecycleStatuses } from '@/utils/entities/helpCenterUtils'

const LIFECYCLE_STATUSES = getSupportLifecycleStatuses()

export function SupportTicketModal({
  setSelectedTicketId,
  replyText,
  setReplyText,
  ratingValue,
  setRatingValue,
  ratingComment,
  setRatingComment,
  ticketMeta,
  selectedTicket,
  handleSendReply,
  handleConfirmResolution,
  handleReopenTicket,
}) {
  return (
    <Modal
      open={Boolean(selectedTicket)}
      onClose={() => setSelectedTicketId(null)}
      title={selectedTicket ? `${selectedTicket.id} — ${selectedTicket.subject}` : 'Support Ticket'}
      size="lg"
    >
      {selectedTicket && (() => {
        const meta = ticketMeta[selectedTicket.id] || {}
        const visibleMessages = (selectedTicket.messages || []).filter((m) => !m.isInternal)
        const stepIdx = Math.max(0, LIFECYCLE_STATUSES.indexOf(selectedTicket.status))
        return (
          <div className="stack-md">
            {/* Lifecycle Stepper (Change 56) */}
            <div className="rounded-3-border gap-1-5 p-3-bg-surface-muted grid help-center-panel">
              {LIFECYCLE_STATUSES.map((st, idx) => (
                <div key={st} className="stack-tight">
                  <div
                    className={cn(
                      'rounded-full h-1-5',
                      idx <= stepIdx ? 'bar-primary' : 'bar-neutral'
                    )}
                  />
                  <div
                    className={cn(
                      'ellipsis text-10px text-semibold',
                      idx <= stepIdx ? 'text-strong' : 'text-faint'
                    )}
                  >
                    {st}
                  </div>
                </div>
              ))}
            </div>

            {meta.attachments?.length > 0 && (
              <div className="flex-gap-2 wrap">
                {meta.attachments.map((att) => (
                  <a
                    key={att.id}
                    href={att.dataUrl}
                    download={att.name}
                    className="inline-row text-small gap-1-5 text-body-2 bg-surface-subtle help-center-name-link"
                  >
                    <FileText className="icon-sm" />
                    {att.name}
                  </a>
                ))}
              </div>
            )}

            {/* Conversation History (Change 55) */}
            <div className="stack-xs overflow-y-auto rounded-3-border p-3-bg-surface-muted help-center-conversation-history-panel">
              <div className="row text-small gap-1-5 text-semibold text-body-2 help-center-conversation-history-row">
                <MessageSquare className="icon-sm text-primary" />
                Conversation History
              </div>
              {visibleMessages.length === 0 ? (
                <p className="text-small text-muted">No messages yet.</p>
              ) : (
                visibleMessages.map((m) => (
                  <div key={m.id} className="stack-tight text-small rounded-2-border p-2-5 bg-surface">
                    <div className="text-11px text-muted between flex">
                      <strong className="text-title">{m.sender}</strong>
                      <span>{m.createdAt}</span>
                    </div>
                    <div className="text-body-2">{m.body}</div>
                  </div>
                ))
              )}
            </div>

            {/* Resolution Confirmation & Reopen + Rating (Change 58) */}
            {selectedTicket.status === 'Resolved' && (
              <div className="stack-sm p-4 bg-success-50 rounded-3 border-success-200">
                <div className="text-small bold help-center-support-marked-ticket-text">
                  Support marked this ticket as Resolved. Confirm resolution or reopen if the issue persists.
                </div>
                <div className="row gap-1-5">
                  <span className="text-small mr-1 help-center-rate-support-label">Rate Support:</span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Button
                      key={n}
                      variant="plain"
                      onClick={() => setRatingValue(n)}
                      className="clickable"
                    >
                      <Star
                        className={cn(
                          'icon-md',
                          n <= ratingValue ? 'star-filled' : 'text-pale'
                        )}
                      />
                    </Button>
                  ))}
                </div>
                <Input
                  placeholder="Optional feedback comment..."
                  value={ratingComment}
                  onChange={(e) => setRatingComment(e.target.value)}
                />
                <div className="flex-gap-2 wrap">
                  <Button
                    size="sm"
                    leftIcon={<CheckCircle2 className="icon-sm" />}
                    onClick={handleConfirmResolution}
                  >
                    Confirm Resolution &amp; Close
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<RotateCcw className="icon-sm" />}
                    onClick={handleReopenTicket}
                  >
                    Reopen Ticket
                  </Button>
                </div>
              </div>
            )}

            {selectedTicket.status === 'Closed' && meta.feedbackRating && (
              <div className="row text-small rounded-3-border between bg-surface-muted-body help-center-closed-rating-panel">
                <span>
                  Closed · Your Rating: <strong>{meta.feedbackRating}/5</strong>
                  {meta.feedbackComment ? ` — "${meta.feedbackComment}"` : ''}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<RotateCcw className="icon-sm" />}
                  onClick={handleReopenTicket}
                >
                  Reopen
                </Button>
              </div>
            )}

            {/* Provide Additional Info (Change 55) */}
            {selectedTicket.status !== 'Closed' && (
              <Form onSubmit={handleSendReply} className="row gap-2">
                <Input
                  placeholder="Provide additional information or reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <Button type="submit" leftIcon={<Send className="icon-sm" />} className="keep-size">
                  Send
                </Button>
              </Form>
            )}
          </div>
        )
      })()}
    </Modal>
  )
}
