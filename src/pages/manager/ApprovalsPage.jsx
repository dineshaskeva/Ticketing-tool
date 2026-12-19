import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, CheckSquare, ExternalLink, GitPullRequest, X } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Modal,
  RequirePermission,
  Skeleton,
  Tabs,
  Textarea,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/formatters'

const RISK_TONE = {
  low: 'emerald',
  medium: 'amber',
  high: 'rose',
}

export default function ApprovalsPage() {
  const shouldReduceMotion = useReducedMotion()
  const currentUser = useAuthStore((s) => s.currentUser)
  const approvals = useTicketStore((s) => s.approvals)
  const tickets = useTicketStore((s) => s.tickets)
  const resolveApproval = useTicketStore((s) => s.resolveApproval)
  const pushToJira = useTicketStore((s) => s.pushToJira)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('pending')
  const [drawerTicketId, setDrawerTicketId] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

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

  const filtered = useMemo(
    () => companyApprovals.filter((a) => a.status === activeTab),
    [companyApprovals, activeTab]
  )

  const getUser = (id) => users.find((u) => u.id === id) || null
  const getTicket = (id) => tickets.find((t) => t.id === id) || null

  const handleConfirmReject = (e) => {
    e.preventDefault()
    if (!rejectTarget || !rejectReason.trim()) {
      setRejectError('A rejection reason is required so the agent knows what to revise.')
      return
    }
    const res = resolveApproval(
      rejectTarget.id,
      { decision: 'rejected', reason: rejectReason },
      currentUser
    )
    if (res.ok) {
      setRejectTarget(null)
      setRejectReason('')
      setRejectError('')
    } else {
      setRejectError(res.error)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Code Change Approvals</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Review engineering change requests before pushing fixes to Jira development.
        </p>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { key: 'pending', label: 'Pending', count: counts.pending },
          { key: 'approved', label: 'Approved', count: counts.approved },
          { key: 'rejected', label: 'Rejected', count: counts.rejected },
        ]}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title={`No ${activeTab} approvals`}
          description="Code change approval requests from your agents will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((apr) => {
              const requester = getUser(apr.requestedBy)
              const reviewer = apr.reviewedBy ? getUser(apr.reviewedBy) : null
              const ticket = getTicket(apr.ticketId)

              return (
                <motion.div
                  key={apr.id}
                  layout={!shouldReduceMotion}
                  initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDrawerTicketId(apr.ticketId)}
                          className="font-mono text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 px-2 py-0.5 rounded transition-colors cursor-pointer"
                        >
                          {apr.ticketId}
                        </button>
                        <Badge tone={RISK_TONE[apr.riskLevel] || 'slate'}>
                          {apr.riskLevel.toUpperCase()} RISK
                        </Badge>
                        <Badge tone="purple">
                          <GitPullRequest className="w-3 h-3" /> {apr.module}
                        </Badge>
                      </div>
                      <span className="text-xs text-slate-400 shrink-0">
                        {formatRelativeTime(apr.createdAt)}
                      </span>
                    </div>

                    {ticket && (
                      <button
                        type="button"
                        onClick={() => setDrawerTicketId(ticket.id)}
                        className="text-left text-sm font-semibold text-slate-900 hover:text-brand-700 line-clamp-1 block"
                      >
                        {ticket.title}
                      </button>
                    )}

                    <p className="text-sm text-slate-600 leading-relaxed">{apr.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Avatar name={requester?.name || 'Agent'} size="xs" />
                      <div className="text-xs">
                        <span className="text-slate-500">Requested by </span>
                        <span className="font-medium text-slate-900">
                          {requester?.name || 'Agent'}
                        </span>
                      </div>
                    </div>

                    {apr.status === 'pending' ? (
                      <RequirePermission permission="approval.resolve">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<X className="w-3.5 h-3.5 text-rose-600" />}
                            onClick={() => {
                              setRejectTarget(apr)
                              setRejectReason('')
                              setRejectError('')
                            }}
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            leftIcon={<Check className="w-3.5 h-3.5" />}
                            onClick={() =>
                              resolveApproval(apr.id, { decision: 'approved' }, currentUser)
                            }
                          >
                            Approve
                          </Button>
                        </div>
                      </RequirePermission>
                    ) : (
                      <div className="flex items-center gap-2 text-xs">
                        {reviewer && (
                          <span className="text-slate-500">
                            {apr.status === 'approved' ? 'Approved' : 'Rejected'} by{' '}
                            <strong className="text-slate-700">{reviewer.name}</strong>
                          </span>
                        )}
                        {apr.status === 'approved' && ticket && !ticket.jiraKey && (
                          <RequirePermission permission="jira.push">
                            <Button
                              size="sm"
                              variant="secondary"
                              leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                              onClick={() =>
                                pushToJira(ticket.id, { summary: ticket.title }, currentUser)
                              }
                            >
                              Push to Jira
                            </Button>
                          </RequirePermission>
                        )}
                        {ticket?.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
                      </div>
                    )}
                  </div>

                  {apr.reviewReason && (
                    <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600">
                      <span className="font-medium text-slate-800">Note: </span>
                      {apr.reviewReason}
                    </div>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject Approval for ${rejectTarget?.ticketId || ''}`}
        description="Provide feedback so the agent can revise the fix and return to In Progress."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" type="submit" form="reject-approval-form">
              Confirm Rejection
            </Button>
          </>
        }
      >
        <form id="reject-approval-form" onSubmit={handleConfirmReject}>
          <Textarea
            label="Rejection Reason"
            placeholder="e.g., Missing unit test coverage for edge case..."
            value={rejectReason}
            onChange={(e) => {
              setRejectReason(e.target.value)
              setRejectError('')
            }}
            error={rejectError}
            rows={3}
            required
          />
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
