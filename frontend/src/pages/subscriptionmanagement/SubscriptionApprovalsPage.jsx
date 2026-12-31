import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, FileText, MoreVertical, Search, ShieldCheck, XCircle } from 'lucide-react'
import { ProformaBuilderPage, loadCompanyProformaSettings } from '@/components/tabs/ProformaInvoiceStudio'
import { Badge, Button, ConfirmDialog, Dropdown, Input, Select, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  approveSubscriptionRequest,
  generateAndSendPlanInvoice,
  rejectSubscriptionRequest,
} from '@/redux/slices/platformSlice'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { RequestDetailsModal } from '@/components/modals/subscriptionmanagement/RequestDetailsModal'
import { PaymentProofModal } from '@/components/modals/subscriptionmanagement/PaymentProofModal'
import { RejectRequestModal } from '@/components/modals/subscriptionmanagement/RejectRequestModal'

const PAGE_SIZE = 6

export default function SubscriptionApprovalsPage() {
  const dispatch = useDispatch()
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests)
  const tenants = useSelector((s) => s.platform.tenants)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [viewReq, setViewReq] = useState(null)
  const [proofReq, setProofReq] = useState(null)
  const [proformaTarget, setProformaTarget] = useState(null)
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

  const openProformaModal = (req, tenant) => {
    setProformaTarget({ req, tenant })
  }

  const handleRejectSubmit = (e) => {
    e.preventDefault()
    if (!rejectTarget) return
    const res = dispatch(rejectSubscriptionRequest(rejectTarget.id, rejectReason))
    if (!res.ok) {
      setRejectError(res.error)
      return
    }
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  if (proformaTarget) {
    const { req, tenant } = proformaTarget
    const companySettings = loadCompanyProformaSettings()
    return (
      <ProformaBuilderPage
        companySettings={companySettings}
        tenants={tenants}
        initialProforma={{
          id: `pi-${req.id}`,
          proformaNumber: `ASK/PI/${new Date().getFullYear()}/${String(Date.now()).slice(-3)}`,
          date: new Date().toISOString().slice(0, 10),
          heading: req.requestType || 'SUBSCRIPTION',
          projectTenantId: tenant?.id || '',
          customerName: tenant?.name || req.tenantId,
          billingAddress: tenant?.location || tenant?.ownerEmail || '',
          items: [
            {
              description: `${req.requestedPlanName} (${req.cycle})`,
              amount: Number(req.amount || 0),
            },
          ],
          discount: 0,
          taxName: 'GST',
          taxPercent: 18,
          note: req.notes || '',
          status: 'Draft',
          companyOverride: { ...companySettings },
        }}
        onBack={() => setProformaTarget(null)}
        onSendProforma={(sentDoc) => {
          dispatch(generateAndSendPlanInvoice(req.id, {
            invoiceNumber: sentDoc.proformaNumber,
            amount: Number(sentDoc.taxable ?? sentDoc.subtotal ?? req.amount ?? 0),
            taxRate: Number(sentDoc.taxPercent ?? 18),
            dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
            notes: sentDoc.note || '',
          }))
          setProformaTarget(null)
        }}
      />
    )
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Subscription Approvals</span>
        </div>
        <h1 className="page-title">
          Subscription Approvals
        </h1>
        <p className="text-body text-muted mt-0-5">
          Review trial conversions, plan upgrades, renewals, and plan change requests
        </p>
      </div>

      {/* Table Card with Inline Search & Filter Toolbar */}
      <div className="table-card">
        <div className="row border-bottom gap-3 p-4 wrap">
          <div className="relative-full-width subscription-approvals-block">
            <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
            <Input
              bare
              size="small"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search business, owner, or requested plan..."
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
            <option value="all">All Statuses</option>
            <option value="pending">Pending Invoice</option>
            <option value="invoice_sent">Invoice Sent</option>
            <option value="proof_submitted">Proof Submitted</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>

        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'business_owner',
                label: <>Business &amp; Owner</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ req, tenant }) => (
                  <><div className="card-title-soft">{tenant?.name || req.tenantId}</div>
                  <div className="text-muted">{tenant?.ownerName || '—'}</div></>
                ),
              },
              {
                key: 'request_type',
                label: 'Request Type',
                headerClassName: 'data-cell',
                className: 'medium data-cell text-title',
                render: ({ req }) => req.requestType || 'Plan Change',
              },
              {
                key: 'current_requested_plan',
                label: 'Current → Requested Plan',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: ({ req, tenant }) => (
                  <><div className="text-muted">{req.currentPlanName || tenant?.plan} &rarr;</div>
                  <div className="text-semibold text-success-700">
                    {req.requestedPlanName} ({req.cycle} · {formatINR(req.amount)})
                  </div></>
                ),
              },
              {
                key: 'request_date',
                label: 'Request Date',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell-secondary',
                render: ({ req }) => formatDate(req.submittedAt),
              },
              {
                key: 'payment_status',
                label: 'Payment Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: ({ req }) => (
                  <Badge tone={req.paymentStatus === 'Verified' ? 'emerald' : 'amber'}>
                    {req.paymentStatus || 'Pending'}
                  </Badge>
                ),
              },
              {
                key: 'approval_status',
                label: 'Approval Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: ({ req }) => (
                  <><Badge
                    tone={
                      req.status === 'approved'
                        ? 'emerald'
                        : req.status === 'rejected'
                        ? 'rose'
                        : req.status === 'proof_submitted'
                        ? 'sky'
                        : 'amber'
                    }
                  >
                    {req.status === 'pending'
                      ? 'Pending Invoice'
                      : req.status === 'invoice_sent'
                      ? 'Invoice Sent'
                      : req.status === 'proof_submitted'
                      ? 'Proof Submitted'
                      : req.status}
                  </Badge>
                  {req.invoiceId && (
                    <div className="text-11px text-muted mt-0-5 code-text">
                      {req.invoiceId}
                    </div>
                  )}</>
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell',
                render: ({ req, tenant }) => (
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
                        label: 'View Request',
                        icon: <Eye className="icon-md" />,
                        onClick: () => setViewReq({ req, tenant }),
                      },
                      (req.proofImageUrl || req.transactionRef) && {
                        label: 'View Proof',
                        icon: <ShieldCheck className="icon-md" />,
                        onClick: () => setProofReq({ req, tenant }),
                      },
                      req.status === 'pending' && {
                        label: 'Generate & Send Invoice',
                        icon: <FileText className="icon-md" />,
                        onClick: () => openProformaModal(req, tenant),
                      },
                      ['proof_submitted', 'invoice_sent'].includes(req.status) && {
                        label:
                          req.requestType === 'Integration Add-on'
                            ? 'Approve & Activate Integration'
                            : 'Approve & Activate Plan',
                        icon: <CheckCircle2 className="icon-md" />,
                        onClick: () => setApproveTarget(req),
                      },
                      !['approved', 'rejected'].includes(req.status) && {
                        label: 'Reject Request',
                        icon: <XCircle className="icon-md" />,
                        danger: true,
                        onClick: () => {
                          setRejectError('')
                          setRejectReason('')
                          setRejectTarget(req)
                        },
                      },
                    ].filter(Boolean)}
                  />
                ),
              },
            ]}
            data={paged}
            rowKey={({ req }) => req.id}
            emptyText="No subscription requests found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {rows.length} request(s)</span>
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

      {/* View Request Modal */}
      <RequestDetailsModal viewReq={viewReq} setViewReq={setViewReq} />

      {/* View Payment Proof Modal */}
      <PaymentProofModal dispatch={dispatch} proofReq={proofReq} setProofReq={setProofReq} />

      {/* Approve Confirmation */}
      <ConfirmDialog
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        onConfirm={() => {
          if (approveTarget) dispatch(approveSubscriptionRequest(approveTarget.id))
          setApproveTarget(null)
        }}
        title="Approve Subscription Request?"
        description={`This will activate the ${approveTarget?.requestedPlanName} plan and notify the Business Owner.`}
        confirmLabel="Approve"
        variant="primary"
      />

      {/* Reject with Mandatory Reason */}
      <RejectRequestModal
        rejectTarget={rejectTarget}
        setRejectTarget={setRejectTarget}
        rejectReason={rejectReason}
        setRejectReason={setRejectReason}
        rejectError={rejectError}
        handleRejectSubmit={handleRejectSubmit}
      />
    </div>
  )
}
