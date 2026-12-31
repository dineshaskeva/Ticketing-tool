import { useMemo, useState } from 'react'
import { CheckCircle2, Search, XCircle } from 'lucide-react'
import { Badge, Button, Modal, Select, Textarea } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { approveL2Escalation, rejectL2Escalation } from '@/redux/slices/internalSupportSlice'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalEscalationsPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const escalations = useSelector((s) => s.internalSupport.escalations)
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const users = useSelector((s) => s.users.users)

  const isManager = currentUser?.role === 'INTERNAL_SUPPORT_MANAGER'
  const [statusFilter, setStatusFilter] = useState(isManager ? 'pending' : 'approved')
  const [search, setSearch] = useState('')

  const l2Agents = useMemo(
    () => users.filter((u) => u.role === 'INTERNAL_SUPPORT_L2' && u.status === 'active'),
    [users]
  )

  const [approveTarget, setApproveTarget] = useState(null)
  const [targetL2Id, setTargetL2Id] = useState(l2Agents[0]?.id || '')
  const [approveRemarks, setApproveRemarks] = useState('')

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectRemarks, setRejectRemarks] = useState('')
  const [rejectError, setRejectError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return escalations.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false
      if (!q) return true
      return (
        e.ticketId.toLowerCase().includes(q) ||
        e.requestedByName.toLowerCase().includes(q) ||
        e.reason.toLowerCase().includes(q)
      )
    })
  }, [escalations, statusFilter, search])

  const handleApprove = (e) => {
    e.preventDefault()
    if (!approveTarget) return
    dispatch(approveL2Escalation(approveTarget.id, targetL2Id || l2Agents[0]?.id, currentUser, approveRemarks))
    setApproveTarget(null)
    setApproveRemarks('')
  }

  const handleReject = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    setRejectError('')
    const res = dispatch(rejectL2Escalation(rejectTarget.id, currentUser, rejectRemarks))
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectRemarks('')
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">
          {isManager ? 'L1-to-L2 Escalation Queue' : 'Approved L2 Escalation Requests'}
        </h1>
        <p className="text-body text-muted mt-0-5">
          {isManager
            ? 'Review L1 assistance requests and assign approved escalations to L2 engineers'
            : 'Escalated technical tickets approved by the Internal Support Manager'}
        </p>
      </div>

      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box-small">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket ID, L1 agent, or reason..."
            className="input input-sm full-width-pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input input-sm"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="stack-sm">
        {filtered.length === 0 ? (
          <div className="text-center-muted text-small rounded-4-border-80 p-10-bg-surface">
            No escalation requests match your filter.
          </div>
        ) : (
          filtered.map((esc) => {
            const tk = tickets.find((t) => t.id === esc.ticketId)
            const l2 = users.find((u) => u.id === esc.targetL2Id)
            return (
              <div key={esc.id} className="stack-sm p-5-bg-surface-shadow rounded-4-border-80">
                <div className="row-top between gap-3 wrap">
                  <div>
                    <div className="row gap-2">
                      <span className="text-body text-bold-primary-dark">{esc.ticketId}</span>
                      <span className="card-title-soft">{tk?.subject || ''}</span>
                    </div>
                    <div className="text-small text-muted mt-0-5">
                      Requested by <strong>{esc.requestedByName}</strong> · {formatRelativeTime(esc.createdAt)}
                      {l2 ? ` · Assigned L2: ${l2.name}` : ''}
                    </div>
                  </div>
                  <Badge tone={esc.status === 'approved' ? 'emerald' : esc.status === 'rejected' ? 'rose' : 'amber'}>
                    {esc.status}
                  </Badge>
                </div>

                <div className="grid-1 text-small gap-3 internal-escalations-reason-grid">
                  <div className="rounded-3-border p-3-bg-surface-muted">
                    <div className="text-semibold text-body-2">Reason</div>
                    <div className="mt-0-5-secondary">{esc.reason}</div>
                  </div>
                  <div className="rounded-3-border p-3-bg-surface-muted">
                    <div className="text-semibold text-body-2">Diagnostics</div>
                    <div className="mt-0-5-secondary">{esc.diagnostics}</div>
                  </div>
                </div>

                {esc.reviewRemarks && (
                  <div className="text-small text-secondary">
                    <strong>Manager Remarks:</strong> {esc.reviewRemarks}
                  </div>
                )}

                {isManager && esc.status === 'pending' && (
                  <div className="row gap-2-pt-1">
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<CheckCircle2 className="icon-sm" />}
                      onClick={() => {
                        setTargetL2Id(l2Agents[0]?.id || '')
                        setApproveTarget(esc)
                      }}
                    >
                      Approve &amp; Assign L2
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<XCircle className="icon-sm" />}
                      onClick={() => {
                        setRejectError('')
                        setRejectRemarks('')
                        setRejectTarget(esc)
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Approve Modal */}
      <Modal open={Boolean(approveTarget)} onClose={() => setApproveTarget(null)} title="Approve L2 Escalation">
        <form onSubmit={handleApprove} className="stack-md">
          <Select
            label="Assign to L2 Engineer"
            value={targetL2Id}
            onChange={(e) => setTargetL2Id(e.target.value)}
            options={l2Agents.map((a) => ({ value: a.id, label: a.name }))}
          />
          <Textarea
            label="Remarks (Optional)"
            value={approveRemarks}
            onChange={(e) => setApproveRemarks(e.target.value)}
            rows={2}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setApproveTarget(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Approve Escalation</Button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject L2 Escalation">
        <form onSubmit={handleReject} className="stack-md">
          {rejectError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>}
          <Textarea
            label="Mandatory Rejection Remarks"
            value={rejectRemarks}
            onChange={(e) => setRejectRemarks(e.target.value)}
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" type="submit">Reject</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
