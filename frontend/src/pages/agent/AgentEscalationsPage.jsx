import { useMemo, useState } from 'react'
import { ArrowUpRight, Plus, RotateCcw } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, Button, EmptyState, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function AgentEscalationsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const approvals = useTicketStore((s) => s.approvals)
  const requestEscalation = useTicketStore((s) => s.requestEscalation)

  const isL1 = currentUser?.role === 'L1_AGENT'

  const myEligibleTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          (t.assigneeId === currentUser?.id || t.ownerAgentId === currentUser?.id) &&
          !['resolved', 'closed', 'approval'].includes(t.status)
      ),
    [tickets, currentUser]
  )

  const myRequests = useMemo(
    () =>
      approvals.filter(
        (a) => a.companyId === currentUser?.companyId && a.requestedBy === currentUser?.id
      ),
    [approvals, currentUser]
  )

  const [open, setOpen] = useState(false)
  const [ticketId, setTicketId] = useState('')
  const [reason, setReason] = useState('')
  const [diagnostics, setDiagnostics] = useState('')
  const [error, setError] = useState('')
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const res = requestEscalation(
      { ticketId: ticketId || myEligibleTickets[0]?.id, reason, diagnostics },
      currentUser
    )
    if (!res.ok) {
      setError(res.error)
      return
    }
    setReason('')
    setDiagnostics('')
    setOpen(false)
  }

  return (
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isL1 ? 'L1-to-L2 Escalation / Handoff' : 'L2-to-L1 Handoff Requests'}
          </h1>
          <p className="page-subtitle">
            {isL1
              ? 'Submit an escalation request with mandatory reason to Manager for L2 assignment.'
              : 'Submit an L1 handoff request with mandatory reason to Manager for L1 assignment.'}
          </p>
        </div>
        <Button
          leftIcon={isL1 ? <ArrowUpRight className="icon-md" /> : <RotateCcw className="icon-md" />}
          disabled={myEligibleTickets.length === 0}
          onClick={() => {
            setTicketId(myEligibleTickets[0]?.id || '')
            setError('')
            setOpen(true)
          }}
        >
          {isL1 ? 'Request L2 Escalation' : 'Request L1 Handoff'}
        </Button>
      </div>

      {myRequests.length === 0 ? (
        <div className="agent-escalations-card">
          <EmptyState
            icon={<Plus className="icon-2xl" />}
            title="No escalation requests submitted"
            description="Submit a request when a ticket requires Manager-approved reassignment."
          />
        </div>
      ) : (
        <div className="stack-sm">
          {myRequests.map((req) => {
            const tk = tickets.find((t) => t.id === req.ticketId)
            return (
              <div key={req.id} className="agent-escalations-diagnostics-card">
                <div className="wrap-bar">
                  <div className="row">
                    <button
                      type="button"
                      onClick={() => setDrawerTicketId(req.ticketId)}
                      className="agent-escalations-drawer-ticket-id-button"
                    >
                      {req.ticketId}
                    </button>
                    <span className="card-title-soft">{tk?.title || ''}</span>
                  </div>
                  <Badge tone={req.status === 'approved' ? 'emerald' : req.status === 'rejected' ? 'rose' : 'amber'}>
                    {req.status}
                  </Badge>
                </div>
                <div className="text-body">
                  <strong>Reason:</strong> {req.reason || req.description}
                </div>
                {req.diagnostics && (
                  <div className="text-secondary">
                    <strong>Diagnostics:</strong> {req.diagnostics}
                  </div>
                )}
                {req.reviewReason && (
                  <div className={`agent-escalations-review-reason-panel ${req.status === 'rejected' ? 'agent-escalations-review-reason-panel-rejected' : 'agent-escalations-review-reason-panel-not-rejected'}`}>
                    <strong>Manager Decision Remarks:</strong> {req.reviewReason}
                  </div>
                )}
                <div className="text-faint">Submitted {formatRelativeTime(req.createdAt)}</div>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={isL1 ? 'Request L2 Escalation' : 'Request L1 Handoff'}
        description="Requests go to your Manager for approval. Direct reassignment is disabled."
      >
        <form onSubmit={handleSubmit} className="stack-md">
          {error && <div className="form-error">{error}</div>}
          <Select
            label="Select Assigned Ticket"
            value={ticketId}
            onChange={(e) => setTicketId(e.target.value)}
            options={myEligibleTickets.map((t) => ({
              value: t.id,
              label: `${t.id} — ${t.title}`,
            }))}
          />
          <Textarea
            label="Mandatory Reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Explain why this ticket needs Manager-approved escalation/handoff..."
            rows={3}
            required
          />
          <Textarea
            label="Diagnostics / Notes (Optional)"
            value={diagnostics}
            onChange={(e) => setDiagnostics(e.target.value)}
            placeholder="Steps tried, logs, or reproduction context..."
            rows={2}
          />
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit to Manager</Button>
          </div>
        </form>
      </Modal>

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
