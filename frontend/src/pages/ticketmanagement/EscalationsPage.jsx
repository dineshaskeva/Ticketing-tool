import { useMemo, useState } from 'react'
import { ArrowUpRight, Plus, RotateCcw } from 'lucide-react'
import { TicketDrawer } from '@/components/elements/TicketDrawer'
import { Badge, Button, EmptyState } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { requestEscalation } from '@/redux/slices/ticketsSlice'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { RequestEscalationModal } from '@/components/modals/ticketmanagement/RequestEscalationModal'

export default function EscalationsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const approvals = useSelector((s) => s.tickets.approvals)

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
    const res = dispatch(requestEscalation(
      { ticketId: ticketId || myEligibleTickets[0]?.id, reason, diagnostics },
      currentUser
    ))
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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            {isL1 ? 'L1-to-L2 Escalation / Handoff' : 'L2-to-L1 Handoff Requests'}
          </h1>
          <p className="text-body text-muted mt-0-5">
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
        <div className="rounded-3-border bg-surface p-8">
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
              <div key={req.id} className="text-small-stack-2-5 p-5-bg-surface-shadow rounded-3-border">
                <div className="row between wrap-gap-2">
                  <div className="row gap-2">
                    <Button
                      variant="plain"
                      onClick={() => setDrawerTicketId(req.ticketId)}
                      className="text-body text-bold-primary-dark hover-underline clickable"
                    >
                      {req.ticketId}
                    </Button>
                    <span className="card-title-soft">{tk?.title || ''}</span>
                  </div>
                  <Badge tone={req.status === 'approved' ? 'emerald' : req.status === 'rejected' ? 'rose' : 'amber'}>
                    {req.status}
                  </Badge>
                </div>
                <div className="text-body-2">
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

      <RequestEscalationModal
        isL1={isL1}
        myEligibleTickets={myEligibleTickets}
        open={open}
        setOpen={setOpen}
        ticketId={ticketId}
        setTicketId={setTicketId}
        reason={reason}
        setReason={setReason}
        diagnostics={diagnostics}
        setDiagnostics={setDiagnostics}
        error={error}
        handleSubmit={handleSubmit}
      />

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
