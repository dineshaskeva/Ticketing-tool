import { useMemo, useState } from 'react'
import { CheckCircle2, Search, XCircle } from 'lucide-react'
import { Badge, Button, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useInternalSupportStore } from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

export default function InternalEscalationsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const escalations = useInternalSupportStore((s) => s.escalations)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const approveL2Escalation = useInternalSupportStore((s) => s.approveL2Escalation)
  const rejectL2Escalation = useInternalSupportStore((s) => s.rejectL2Escalation)
  const users = useUserStore((s) => s.users)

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
    approveL2Escalation(approveTarget.id, targetL2Id || l2Agents[0]?.id, currentUser, approveRemarks)
    setApproveTarget(null)
    setApproveRemarks('')
  }

  const handleReject = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    setRejectError('')
    const res = rejectL2Escalation(rejectTarget.id, currentUser, rejectRemarks)
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectRemarks('')
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {isManager ? 'L1-to-L2 Escalation Queue' : 'Approved L2 Escalation Requests'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isManager
            ? 'Review L1 assistance requests and assign approved escalations to L2 engineers'
            : 'Escalated technical tickets approved by the Internal Support Manager'}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket ID, L1 agent, or reason..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-xs text-slate-500">
            No escalation requests match your filter.
          </div>
        ) : (
          filtered.map((esc) => {
            const tk = tickets.find((t) => t.id === esc.ticketId)
            const l2 = users.find((u) => u.id === esc.targetL2Id)
            return (
              <div key={esc.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-700 text-sm">{esc.ticketId}</span>
                      <span className="font-semibold text-slate-900 text-sm">{tk?.subject || ''}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Requested by <strong>{esc.requestedByName}</strong> · {formatRelativeTime(esc.createdAt)}
                      {l2 ? ` · Assigned L2: ${l2.name}` : ''}
                    </div>
                  </div>
                  <Badge tone={esc.status === 'approved' ? 'emerald' : esc.status === 'rejected' ? 'rose' : 'amber'}>
                    {esc.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="font-semibold text-slate-700">Reason</div>
                    <div className="text-slate-600 mt-0.5">{esc.reason}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="font-semibold text-slate-700">Diagnostics</div>
                    <div className="text-slate-600 mt-0.5">{esc.diagnostics}</div>
                  </div>
                </div>

                {esc.reviewRemarks && (
                  <div className="text-xs text-slate-600">
                    <strong>Manager Remarks:</strong> {esc.reviewRemarks}
                  </div>
                )}

                {isManager && esc.status === 'pending' && (
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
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
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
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
        <form onSubmit={handleApprove} className="space-y-4">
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setApproveTarget(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Approve Escalation</Button>
          </div>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject L2 Escalation">
        <form onSubmit={handleReject} className="space-y-4">
          {rejectError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{rejectError}</div>}
          <Textarea
            label="Mandatory Rejection Remarks"
            value={rejectRemarks}
            onChange={(e) => setRejectRemarks(e.target.value)}
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="danger" type="submit">Reject</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
