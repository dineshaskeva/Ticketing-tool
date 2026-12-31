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
    <div className="stack-lg">
      <div>
        <div className="stat-label">
          Super Admin <span className="dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">Payment Verification</span>
        </div>
        <h1 className="page-title">
          Payment Verification Queue
        </h1>
        <p className="page-subtitle">
          Verify transaction references and uploaded payment proofs before activating paid subscriptions
        </p>
      </div>

      {/* Filters */}
      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, owner, or transaction ref..."
            className="search-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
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
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No payment verification records found.
                  </td>
                </tr>
              ) : (
                paged.map((pv) => (
                  <tr key={pv.id} className="data-row">
                    <td className="data-cell">
                      <div className="card-title-soft">{pv.businessName}</div>
                      <div className="text-muted">{pv.ownerName}</div>
                    </td>
                    <td className="data-cell-nowrap">
                      <span className="text-semibold-title">{pv.planName}</span>{' '}
                      <span className="text-muted">({pv.cycle})</span>
                    </td>
                    <td className="payment-verification-table-cell">
                      {formatINR(pv.amount)}
                    </td>
                    <td className="payment-verification-transaction-ref-table-cell">
                      {pv.transactionRef}
                    </td>
                    <td className="data-cell-nowrap-secondary">
                      {formatDate(pv.submittedAt)}
                    </td>
                    <td className="data-cell-nowrap">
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
                    <td className="data-cell-right-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="icon-button"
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

        <div className="table-footer">
          <span>Showing {paged.length} of {filtered.length} payment(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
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
          <div className="form-stack-compact">
            <div><span className="text-faint">Business:</span> <strong>{viewPayment.businessName}</strong></div>
            <div><span className="text-faint">Owner:</span> <strong>{viewPayment.ownerName}</strong></div>
            <div><span className="text-faint">Plan:</span> <strong>{viewPayment.planName} ({viewPayment.cycle})</strong></div>
            <div><span className="text-faint">Amount:</span> <strong>{formatINR(viewPayment.amount)}</strong></div>
            <div><span className="text-faint">Transaction Ref:</span> <strong className="code-text">{viewPayment.transactionRef}</strong></div>
            <div className="payment-verification-proof-name-panel">
              <FileImage className="icon-md-primary" />
              <span className="text-medium-weight-title">{viewPayment.proofName || 'Uploaded payment receipt'}</span>
            </div>
            {viewPayment.rejectionReason && (
              <div className="payment-verification-rejection-reason-box">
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
        <form onSubmit={handleReject} className="stack-md">
          {rejectError && (
            <div className="form-error">{rejectError}</div>
          )}
          <Textarea
            label="Mandatory Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g., UTR reference mismatch or unreadable receipt..."
            rows={3}
            required
          />
          <div className="form-actions">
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
