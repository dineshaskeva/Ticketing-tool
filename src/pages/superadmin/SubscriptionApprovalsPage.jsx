import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, MoreVertical, Search, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Modal, Textarea } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { formatDate, formatINR } from '@/utils/formatters'

const PAGE_SIZE = 6

export default function SubscriptionApprovalsPage() {
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const tenants = usePlatformStore((s) => s.tenants)
  const approveSubscriptionRequest = usePlatformStore((s) => s.approveSubscriptionRequest)
  const rejectSubscriptionRequest = usePlatformStore((s) => s.rejectSubscriptionRequest)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [viewReq, setViewReq] = useState(null)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (subscriptionRequests || [])
      .map((req) => {
        const tenant = tenants.find((t) => t.id === req.tenantId)
        return { req, tenant }
      })
      .filter(({ req, tenant }) => {
        if (statusFilter !== 'all' && req.status !== statusFilter) return false
        if (!q) return true
        return (
          (tenant?.name || '').toLowerCase().includes(q) ||
          (tenant?.ownerName || '').toLowerCase().includes(q) ||
          req.requestedPlanName.toLowerCase().includes(q)
        )
      })
  }, [subscriptionRequests, tenants, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleRejectSubmit = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const res = rejectSubscriptionRequest(rejectTarget.id, rejectReason)
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
          <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Subscription Approvals</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Subscription Approvals
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review trial conversions, plan upgrades, renewals, and plan change requests
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, owner, or requested plan..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Request Type</th>
                <th className="py-3.5 px-4">Current &rarr; Requested Plan</th>
                <th className="py-3.5 px-4">Request Date</th>
                <th className="py-3.5 px-4">Payment Status</th>
                <th className="py-3.5 px-4">Approval Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No subscription requests found.
                  </td>
                </tr>
              ) : (
                paged.map(({ req, tenant }) => (
                  <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{tenant?.name || req.tenantId}</div>
                      <div className="text-slate-500">{tenant?.ownerName || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-800">
                      {req.requestType || 'Plan Change'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-500">{req.currentPlanName || tenant?.plan} &rarr;</div>
                      <div className="font-semibold text-emerald-700">
                        {req.requestedPlanName} ({req.cycle} · {formatINR(req.amount)})
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                      {formatDate(req.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={req.paymentStatus === 'Verified' ? 'emerald' : 'amber'}>
                        {req.paymentStatus || 'Pending'}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        tone={
                          req.status === 'approved'
                            ? 'emerald'
                            : req.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                        }
                      >
                        {req.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Request',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setViewReq({ req, tenant }),
                          },
                          req.status === 'pending' && {
                            label: 'Approve Request',
                            icon: <CheckCircle2 className="w-4 h-4" />,
                            onClick: () => setApproveTarget(req),
                          },
                          req.status === 'pending' && {
                            label: 'Reject Request',
                            icon: <XCircle className="w-4 h-4" />,
                            danger: true,
                            onClick: () => {
                              setRejectError('')
                              setRejectReason('')
                              setRejectTarget(req)
                            },
                          },
                        ].filter(Boolean)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {rows.length} request(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* View Request Modal */}
      <Modal
        open={Boolean(viewReq)}
        onClose={() => setViewReq(null)}
        title="Subscription Request Details"
      >
        {viewReq && (
          <div className="space-y-2.5 text-xs">
            <div><span className="text-slate-400">Business:</span> <strong>{viewReq.tenant?.name}</strong></div>
            <div><span className="text-slate-400">Type:</span> <strong>{viewReq.req.requestType}</strong></div>
            <div><span className="text-slate-400">Requested Plan:</span> <strong>{viewReq.req.requestedPlanName} ({viewReq.req.cycle})</strong></div>
            <div><span className="text-slate-400">Amount:</span> <strong>{formatINR(viewReq.req.amount)}</strong></div>
            <div><span className="text-slate-400">Status:</span> <strong>{viewReq.req.status}</strong></div>
            {viewReq.req.rejectionReason && (
              <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700">
                Rejection Reason: {viewReq.req.rejectionReason}
              </div>
            )}
            <div><span className="text-slate-400">Notes:</span> <p className="mt-1 text-slate-700">{viewReq.req.notes || '—'}</p></div>
          </div>
        )}
      </Modal>

      {/* Approve Confirmation */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) approveSubscriptionRequest(approveTarget.id)
          setApproveTarget(null)
        }}
        title="Approve Subscription Request?"
        description={`This will activate the ${approveTarget?.requestedPlanName} plan and notify the Business Owner.`}
        confirmLabel="Approve"
        variant="primary"
      />

      {/* Reject with Mandatory Reason */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Subscription Request"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          {rejectError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Explain why this subscription request is rejected..."
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" type="submit">
              Reject Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
