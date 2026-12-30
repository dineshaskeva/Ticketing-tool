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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isL1 ? 'L1-to-L2 Escalation / Handoff' : 'L2-to-L1 Handoff Requests'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isL1
              ? 'Submit an escalation request with mandatory reason to Manager for L2 assignment.'
              : 'Submit an L1 handoff request with mandatory reason to Manager for L1 assignment.'}
          </p>
        </div>
        <Button
          leftIcon={isL1 ? <ArrowUpRight className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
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
        <div className="bg-white rounded-xl border border-slate-200 p-8">
          <EmptyState
            icon={<Plus className="w-7 h-7" />}
            title="No escalation requests submitted"
            description="Submit a request when a ticket requires Manager-approved reassignment."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {myRequests.map((req) => {
            const tk = tickets.find((t) => t.id === req.ticketId)
            return (
              <div key={req.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDrawerTicketId(req.ticketId)}
                      className="font-bold text-brand-700 text-sm hover:underline cursor-pointer"
                    >
                      {req.ticketId}
                    </button>
                    <span className="font-semibold text-slate-900 text-sm">{tk?.title || ''}</span>
                  </div>
                  <Badge tone={req.status === 'approved' ? 'emerald' : req.status === 'rejected' ? 'rose' : 'amber'}>
                    {req.status}
                  </Badge>
                </div>
                <div className="text-slate-700">
                  <strong>Reason:</strong> {req.reason || req.description}
                </div>
                {req.diagnostics && (
                  <div className="text-slate-600">
                    <strong>Diagnostics:</strong> {req.diagnostics}
                  </div>
                )}
                {req.reviewReason && (
                  <div className={`p-2.5 rounded-lg border ${req.status === 'rejected' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    <strong>Manager Decision Remarks:</strong> {req.reviewReason}
                  </div>
                )}
                <div className="text-slate-400">Submitted {formatRelativeTime(req.createdAt)}</div>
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
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{error}</div>}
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit to Manager</Button>
          </div>
        </form>
      </Modal>

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
