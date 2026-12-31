import { useMemo, useState } from 'react'
import { Check, CheckSquare, Search, X } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Modal,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui'
import { normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function ApprovalsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const approvals = useTicketStore((s) => s.approvals)
  const tickets = useTicketStore((s) => s.tickets)
  const resolveApproval = useTicketStore((s) => s.resolveApproval)
  const users = useUserStore((s) => s.users)

  const [activeTab, setActiveTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  const [approveTarget, setApproveTarget] = useState(null)
  const [selectedAgentId, setSelectedAgentId] = useState('')
  const [approveRemarks, setApproveRemarks] = useState('')

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const companyApprovals = useMemo(
    () => approvals.filter((a) => a.companyId === currentUser?.companyId),
    [approvals, currentUser?.companyId]
  )

  const counts = useMemo(
    () => ({
      pending: companyApprovals.filter((a) => a.status === 'pending').length,
      approved: companyApprovals.filter((a) => a.status === 'approved').length,
      rejected: companyApprovals.filter((a) => a.status === 'rejected').length,
    }),
    [companyApprovals]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return companyApprovals.filter((a) => {
      if (a.status !== activeTab) return false
      if (!q) return true
      return (
        a.ticketId.toLowerCase().includes(q) ||
        (a.requestedByName || '').toLowerCase().includes(q) ||
        (a.reason || a.description || '').toLowerCase().includes(q)
      )
    })
  }, [companyApprovals, activeTab, search])

  const getEligibleTargets = (approval) => {
    if (!approval) return []
    const isL2ToL1 = approval.type === 'L2_TO_L1_ESCALATION' || approval.toTier === 'L1'
    const targetRole = isL2ToL1 ? 'L1_AGENT' : 'L2_AGENT'
    return users.filter(
      (u) =>
        u.companyId === currentUser?.companyId &&
        u.status === 'active' &&
        normalizeRole(u.role, u.tier) === targetRole
    )
  }

  const handleConfirmApprove = (e) => {
    e.preventDefault()
    if (!approveTarget) return
    const res = resolveApproval(
      approveTarget.id,
      { decision: 'approved', targetAgentId: selectedAgentId, reason: approveRemarks },
      currentUser
    )
    if (res.ok) {
      setApproveTarget(null)
      setSelectedAgentId('')
      setApproveRemarks('')
    }
  }

  const handleConfirmReject = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    if (!rejectReason.trim()) {
      setRejectError('A rejection reason is mandatory.')
      return
    }
    const res = resolveApproval(
      rejectTarget.id,
      { decision: 'rejected', reason: rejectReason.trim() },
      currentUser
    )
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  const eligibleForApprove = getEligibleTargets(approveTarget)

  return (
    <div className="stack-xl">
      <div>
        <h1 className="page-title-small">Escalation &amp; Developer Approvals</h1>
        <p className="page-subtitle-dark">
          Review L2-to-L1 escalation requests and L1-to-L2 handoff requests for your organization.
        </p>
      </div>

      <div className="page-header-compact">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            { key: 'pending', label: 'Pending', count: counts.pending },
            { key: 'approved', label: 'Approved', count: counts.approved },
            { key: 'rejected', label: 'Rejected', count: counts.rejected },
          ]}
        />
        <div className="search-box-fixed">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket ID, agent, reason..."
            className="search-input"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="approvals-card">
          <EmptyState
            icon={<CheckSquare className="icon-2xl" />}
            title={`No ${activeTab} requests`}
            description="All escalation and handoff requests for this tab are cleared."
          />
        </div>
      ) : (
        <div className="approvals-grid">
          {filtered.map((a) => {
            const ticket = tickets.find((t) => t.id === a.ticketId)
            const requester = users.find((u) => u.id === a.requestedBy)
            const currentAssignee = users.find((u) => u.id === ticket?.assigneeId)
            const isL2ToL1 = a.type === 'L2_TO_L1_ESCALATION' || a.toTier === 'L1'

            return (
              <div
                key={a.id}
                className="card-square-compact"
              >
                <div className="bar-top-wide">
                  <div>
                    <div className="wrap-row">
                      <button
                        type="button"
                        onClick={() => setDrawerTicketId(a.ticketId)}
                        className="approvals-drawer-ticket-id-button"
                      >
                        {a.ticketId}
                      </button>
                      <Badge tone={isL2ToL1 ? 'amber' : 'indigo'}>
                        {isL2ToL1 ? 'L2 -> L1 Escalation' : 'L1 -> L2 Handoff'}
                      </Badge>
                      <Badge tone={a.status === 'approved' ? 'emerald' : a.status === 'rejected' ? 'rose' : 'sky'}>
                        {a.status}
                      </Badge>
                    </div>
                    <h3 className="approvals-heading">
                      {ticket?.title || 'Ticket'}
                    </h3>
                  </div>
                </div>

                <div className="detail-list">
                  <div>
                    <strong>Reason:</strong> {a.reason || a.description || '—'}
                  </div>
                  {a.diagnostics && (
                    <div>
                      <strong>Diagnostics:</strong> {a.diagnostics}
                    </div>
                  )}
                </div>

                <div className="approvals-requested-bar">
                  <div className="row">
                    <Avatar name={requester?.name || a.requestedByName} size="xs" />
                    <span>
                      Requested by <strong className="text-body">{requester?.name || a.requestedByName || 'Agent'}</strong>
                      {currentAssignee ? ` · Current: ${currentAssignee.name}` : ''}
                    </span>
                  </div>
                  <span>{formatRelativeTime(a.createdAt)}</span>
                </div>

                {a.status === 'pending' ? (
                  <div className="approvals-approve-assign-row">
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<Check className="icon-sm" />}
                      onClick={() => {
                        const opts = getEligibleTargets(a)
                        setSelectedAgentId(opts[0]?.id || '')
                        setApproveRemarks('')
                        setApproveTarget(a)
                      }}
                    >
                      Approve &amp; Assign {isL2ToL1 ? 'L1' : 'L2'}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      leftIcon={<X className="icon-sm" />}
                      onClick={() => {
                        setRejectError('')
                        setRejectReason('')
                        setRejectTarget(a)
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                ) : (
                  a.reviewReason && (
                    <div className="approvals-review-reason-panel">
                      <strong>Decision Remarks:</strong> {a.reviewReason}
                    </div>
                  )
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Approve Modal */}
      <Modal
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={`Approve ${approveTarget?.type === 'L2_TO_L1_ESCALATION' ? 'L2-to-L1 Escalation' : 'L1-to-L2 Handoff'}`}
      >
        <form onSubmit={handleConfirmApprove} className="stack-md">
          <Select
            label={`Assign to Eligible ${approveTarget?.toTier || 'L1'} Agent`}
            value={selectedAgentId}
            onChange={(e) => setSelectedAgentId(e.target.value)}
            options={eligibleForApprove.map((u) => ({
              value: u.id,
              label: `${u.name} (${u.tier || u.role})`,
            }))}
          />
          <Textarea
            label="Approval Remarks (Optional)"
            value={approveRemarks}
            onChange={(e) => setApproveRemarks(e.target.value)}
            rows={2}
          />
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setApproveTarget(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Approve &amp; Reassign</Button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject Request">
        <form onSubmit={handleConfirmReject} className="stack-md">
          {rejectError && <div className="form-error">{rejectError}</div>}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this request is rejected..."
            rows={3}
            required
          />
          <div className="form-actions">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" type="submit">Reject</Button>
          </div>
        </form>
      </Modal>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />
    </div>
  )
}
