import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, FileImage, MoreVertical, Search, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Modal, Textarea } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function PaymentVerificationPage() {
  const paymentVerifications = usePlatformStore((s) => s.paymentVerifications)
  const approvePaymentVerification = usePlatformStore((s) => s.approvePaymentVerification)
  const rejectPaymentVerification = usePlatformStore((s) => s.rejectPaymentVerification)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [viewPayment, setViewPayment] = useState(null)
  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (paymentVerifications || []).filter((pv) => {
      if (statusFilter !== 'all' && pv.status !== statusFilter) return false
      if (!q) return true
      return (
        pv.businessName.toLowerCase().includes(q) ||
        pv.ownerName.toLowerCase().includes(q) ||
        pv.transactionRef.toLowerCase().includes(q)
      )
    })
  }, [paymentVerifications, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleReject = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const res = rejectPaymentVerification(rejectTarget.id, rejectReason)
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
          <span className="text-slate-800 font-medium">Payment Verification</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Payment Verification Queue
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Verify transaction references and uploaded payment proofs before activating paid subscriptions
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
            placeholder="Search business, owner, or transaction ref..."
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
          <option value="all">All Payments</option>
          <option value="pending">Pending Verification</option>
          <option value="approved">Verified / Approved</option>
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
                <th className="py-3.5 px-4">Plan &amp; Cycle</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Transaction Reference</th>
                <th className="py-3.5 px-4">Submitted Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No payment verification records found.
                  </td>
                </tr>
              ) : (
                paged.map((pv) => (
                  <tr key={pv.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{pv.businessName}</div>
                      <div className="text-slate-500">{pv.ownerName}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-800">{pv.planName}</span>{' '}
                      <span className="text-slate-500">({pv.cycle})</span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap tabular-nums">
                      {formatINR(pv.amount)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {pv.transactionRef}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      {formatDate(pv.submittedAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge
                        tone={
                          pv.status === 'approved'
                            ? 'emerald'
                            : pv.status === 'rejected'
                            ? 'rose'
                            : 'amber'
                        }
                      >
                        {pv.status}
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
                            label: 'View Payment & Proof',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => setViewPayment(pv),
                          },
                          pv.status === 'pending' && {
                            label: 'Approve Payment',
                            icon: <CheckCircle2 className="w-4 h-4" />,
                            onClick: () => setApproveTarget(pv),
                          },
                          pv.status === 'pending' && {
                            label: 'Reject Payment',
                            icon: <XCircle className="w-4 h-4" />,
                            danger: true,
                            onClick: () => {
                              setRejectError('')
                              setRejectReason('')
                              setRejectTarget(pv)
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
          <span>Showing {paged.length} of {filtered.length} payment(s)</span>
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

      {/* View Payment & Proof Modal */}
      <Modal
        open={Boolean(viewPayment)}
        onClose={() => setViewPayment(null)}
        title="Payment Proof & Details"
      >
        {viewPayment && (
          <div className="space-y-3 text-xs">
            <div><span className="text-slate-400">Business:</span> <strong>{viewPayment.businessName}</strong></div>
            <div><span className="text-slate-400">Owner:</span> <strong>{viewPayment.ownerName}</strong></div>
            <div><span className="text-slate-400">Plan:</span> <strong>{viewPayment.planName} ({viewPayment.cycle})</strong></div>
            <div><span className="text-slate-400">Amount:</span> <strong>{formatINR(viewPayment.amount)}</strong></div>
            <div><span className="text-slate-400">Transaction Ref:</span> <strong className="font-mono">{viewPayment.transactionRef}</strong></div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
              <FileImage className="w-4 h-4 text-brand-600" />
              <span className="font-medium text-slate-800">{viewPayment.proofName || 'Uploaded payment receipt'}</span>
            </div>
            {viewPayment.rejectionReason && (
              <div className="p-2.5 rounded-lg bg-rose-50 text-rose-700">
                Rejection Reason: {viewPayment.rejectionReason}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Approve Payment Confirmation */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) approvePaymentVerification(approveTarget.id)
          setApproveTarget(null)
        }}
        title="Verify & Approve Payment?"
        description={`Approving ${approveTarget?.transactionRef} (${formatINR(approveTarget?.amount || 0)}) will activate ${approveTarget?.businessName}'s ${approveTarget?.planName} subscription and generate an invoice.`}
        confirmLabel="Approve & Activate"
        variant="primary"
      />

      {/* Reject Payment Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Payment Proof"
      >
        <form onSubmit={handleReject} className="space-y-4">
          {rejectError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., UTR reference mismatch or unreadable receipt..."
            rows={3}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" type="submit">
              Reject Payment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
