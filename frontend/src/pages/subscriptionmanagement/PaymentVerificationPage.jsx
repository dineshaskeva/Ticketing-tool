import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, MoreVertical, Search, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Dropdown, Input, Select, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { approvePaymentVerification, rejectPaymentVerification } from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { PaymentDetailsModal } from '@/components/modals/subscriptionmanagement/PaymentDetailsModal'
import { RejectPaymentModal } from '@/components/modals/subscriptionmanagement/RejectPaymentModal'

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
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search business, owner, or transaction ref..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Payments</option>
          <option value="pending">Pending Verification</option>
          <option value="approved">Verified / Approved</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'business_owner',
                label: <>Business &amp; Owner</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (pv) => (
                  <><div className="card-title-soft">{pv.businessName}</div>
                  <div className="text-muted">{pv.ownerName}</div></>
                ),
              },
              {
                key: 'plan_cycle',
                label: <>Plan &amp; Cycle</>,
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (pv) => (
                  <><span className="text-semibold-title">{pv.planName}</span>{' '}
                  <span className="text-muted">({pv.cycle})</span></>
                ),
              },
              {
                key: 'amount',
                label: 'Amount',
                headerClassName: 'data-cell',
                className: 'bold-tabular-strong nowrap data-cell',
                render: (pv) => formatINR(pv.amount),
              },
              {
                key: 'transaction_reference',
                label: 'Transaction Reference',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell text-body-2 code-text',
                render: (pv) => pv.transactionRef,
              },
              {
                key: 'submitted_date',
                label: 'Submitted Date',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell-secondary',
                render: (pv) => formatDate(pv.submittedAt),
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (pv) => (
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
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: (pv) => (
                  <Dropdown
                    trigger={
                      <Button
                        variant="plain"
                        className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                      >
                        <MoreVertical className="icon-md" />
                      </Button>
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
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No payment verification records found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} payment(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* View Payment & Proof Modal */}
      <PaymentDetailsModal viewPayment={viewPayment} setViewPayment={setViewPayment} />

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
      <RejectPaymentModal
        rejectTarget={rejectTarget}
        setRejectTarget={setRejectTarget}
        rejectReason={rejectReason}
        setRejectReason={setRejectReason}
        rejectError={rejectError}
        handleReject={handleReject}
      />
    </div>
  )
}
