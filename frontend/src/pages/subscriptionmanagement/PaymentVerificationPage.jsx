import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, FileImage, MoreVertical, Search, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Modal, Textarea } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { approvePaymentVerification, rejectPaymentVerification } from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

export default function PaymentVerificationPage() {
  const dispatch = useDispatch()
  const paymentVerifications = useSelector((s) => s.platform.paymentVerifications)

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
    const res = dispatch(rejectPaymentVerification(rejectTarget.id, rejectReason))
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Payment Verification</span>
        </div>
        <h1 className="page-title">
          Payment Verification Queue
        </h1>
        <p className="text-body text-muted mt-0-5">
          Verify transaction references and uploaded payment proofs before activating paid subscriptions
        </p>
      </div>

      {/* Filters */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, owner, or transaction ref..."
            className="input input-sm full-width-pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="input input-sm"
        >
          <option value="all">All Payments</option>
          <option value="pending">Pending Verification</option>
          <option value="approved">Verified / Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Business &amp; Owner</th>
                <th className="data-cell">Plan &amp; Cycle</th>
                <th className="data-cell">Amount</th>
                <th className="data-cell">Transaction Reference</th>
                <th className="data-cell">Submitted Date</th>
                <th className="data-cell">Status</th>
                <th className="text-right data-cell">Actions</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center-muted pt-10-pb-10">
                    No payment verification records found.
                  </td>
                </tr>
              ) : (
                paged.map((pv) => (
                  <tr key={pv.id} className="hover-bg-surface-muted-70 smooth">
                    <td className="data-cell">
                      <div className="card-title-soft">{pv.businessName}</div>
                      <div className="text-muted">{pv.ownerName}</div>
                    </td>
                    <td className="nowrap data-cell">
                      <span className="text-semibold-title">{pv.planName}</span>{' '}
                      <span className="text-muted">({pv.cycle})</span>
                    </td>
                    <td className="bold-tabular-strong nowrap data-cell">
                      {formatINR(pv.amount)}
                    </td>
                    <td className="nowrap data-cell text-body-2 code-text">
                      {pv.transactionRef}
                    </td>
                    <td className="nowrap data-cell-secondary">
                      {formatDate(pv.submittedAt)}
                    </td>
                    <td className="nowrap data-cell">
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
                    <td className="text-right nowrap data-cell">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Payment & Proof',
                            icon: <Eye className="icon-md" />,
                            onClick: () => setViewPayment(pv),
                          },
                          pv.status === 'pending' && {
                            label: 'Approve Payment',
                            icon: <CheckCircle2 className="icon-md" />,
                            onClick: () => setApproveTarget(pv),
                          },
                          pv.status === 'pending' && {
                            label: 'Reject Payment',
                            icon: <XCircle className="icon-md" />,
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

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} payment(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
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
          <div className="stack-sm text-small">
            <div><span className="text-faint">Business:</span> <strong>{viewPayment.businessName}</strong></div>
            <div><span className="text-faint">Owner:</span> <strong>{viewPayment.ownerName}</strong></div>
            <div><span className="text-faint">Plan:</span> <strong>{viewPayment.planName} ({viewPayment.cycle})</strong></div>
            <div><span className="text-faint">Amount:</span> <strong>{formatINR(viewPayment.amount)}</strong></div>
            <div><span className="text-faint">Transaction Ref:</span> <strong className="code-text">{viewPayment.transactionRef}</strong></div>
            <div className="row rounded-3-border p-3-bg-surface-muted gap-2">
              <FileImage className="icon-md text-primary" />
              <span className="medium text-title">{viewPayment.proofName || 'Uploaded payment receipt'}</span>
            </div>
            {viewPayment.rejectionReason && (
              <div className="p-2-5 bg-danger-50 text-danger-700 rounded-2">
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
          if (approveTarget) dispatch(approvePaymentVerification(approveTarget.id))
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
        <form onSubmit={handleReject} className="stack-md">
          {rejectError && (
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., UTR reference mismatch or unreadable receipt..."
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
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
