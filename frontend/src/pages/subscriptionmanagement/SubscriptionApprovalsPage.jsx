import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, Eye, FileText, ReceiptText, XCircle } from 'lucide-react'
import { Button, ConfirmDialog, PlanBadge, RowActions, StatCard } from '@/components/elements'
import { RejectReasonModal } from '@/components/modals/subscriptionmanagement/RejectReasonModal'
import { RequestDetailsModal } from '@/components/modals/subscriptionmanagement/RequestDetailsModal'
import { BILLING_COLUMNS, BillingTable } from '@/components/tabs/BillingTable'
import { usePlatformBilling } from '@/hooks/useCompanyBilling'
import {
  approveSubscriptionRequest,
  moveRequestToInvoice,
  rejectSubscriptionRequest,
} from '@/redux/slices/platformSlice'

const isPending = (request) => request?.state === 'pending'

export default function SubscriptionApprovalsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const requests = usePlatformBilling().requests.filter((r) => !r.isRenewal)
  const [viewedId, setViewedId] = useState(null)
  const [selectedIds, setSelectedIds] = useState([])
  const [approveTargets, setApproveTargets] = useState([])
  const [rejectTarget, setRejectTarget] = useState(null)
  const viewed = requests.find((r) => r.id === viewedId)

  const moveToInvoice = (request) => {
    if (dispatch(moveRequestToInvoice(request.id)).ok) navigate('/superadmin/finance?tab=ready')
  }
  const reject = (request) => {
    setViewedId(null)
    setRejectTarget(request)
  }

  const count = (match) => requests.filter(match).length
  const stats = [
    { title: 'Pending Approval', value: count(isPending), icon: <Clock className="icon-lg" />, tone: 'amber', subtitle: 'Waiting for your decision' },
    { title: 'To Invoice', value: count((r) => ['accepted', 'invoice_ready'].includes(r.state)), icon: <ReceiptText className="icon-lg" />, tone: 'sky', subtitle: 'Approved, no invoice yet' },
    { title: 'Approved', value: count((r) => r.status === 'Approved'), icon: <CheckCircle2 className="icon-lg" />, tone: 'emerald', subtitle: 'All approved requests' },
    { title: 'Rejected', value: count((r) => r.state === 'rejected'), icon: <XCircle className="icon-lg" />, tone: 'rose', subtitle: 'Closed with a reason' },
  ]

  const [firstTarget] = approveTargets
  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Plan Approvals</h1>
        <p className="text-body text-muted mt-0-5">
          Approve or reject plan requests from business owners, then move the approved ones to invoice.
        </p>
      </div>

      <div className="grid-1 gap-4 stat-grid">
        {stats.map((stat, index) => <StatCard key={stat.title} {...stat} index={index} />)}
      </div>

      <BillingTable
        rows={requests}
        searchKeys={['business', 'owner', 'plan']}
        searchPlaceholder="Search business, owner or plan"
        extraFilter={{ key: 'type', label: 'Request Type', allLabel: 'All Request Types' }}
        emptyText="No plan requests found."
        selection={{
          ids: selectedIds,
          onChange: setSelectedIds,
          canSelect: isPending,
          actions: (
            <Button
              size="sm"
              leftIcon={<CheckCircle2 className="icon-sm" />}
              onClick={() => setApproveTargets(requests.filter((r) => selectedIds.includes(r.id)))}
            >
              Approve Selected
            </Button>
          ),
        }}
        columns={[
          BILLING_COLUMNS.business,
          { key: 'type', label: 'Request Type', headerClassName: 'data-cell', className: 'data-cell' },
          {
            ...BILLING_COLUMNS.plan,
            label: 'Requested Plan',
            className: 'data-cell nowrap',
            render: (row) => (
              <span className="inline-row gap-2">
                {row.currentPlan && (
                  <>
                    <span className="text-muted">{row.currentPlan}</span>
                    <ArrowRight className="icon-sm text-muted" role="img" aria-label="to" />
                  </>
                )}
                <PlanBadge name={row.plan} />
              </span>
            ),
          },
          {
            ...BILLING_COLUMNS.amount,
            render: (row) => (
              <>
                {BILLING_COLUMNS.amount.render(row)}
                <div className="text-small text-muted">{row.cycle}</div>
              </>
            ),
          },
          { ...BILLING_COLUMNS.date, label: 'Requested On' },
          BILLING_COLUMNS.status,
          { key: 'stage', label: 'Progress', headerClassName: 'data-cell', className: 'data-cell-secondary' },
          {
            key: 'actions',
            label: 'Actions',
            headerClassName: 'text-right data-cell',
            className: 'text-right nowrap data-cell',
            render: (row) => (
              <div className="inline-row-wide">
                {row.state === 'accepted' && (
                  <Button size="sm" leftIcon={<FileText className="icon-sm" />} onClick={() => moveToInvoice(row)}>
                    Move to Invoice
                  </Button>
                )}
                <RowActions
                  name={`${row.business} ${row.plan}`}
                  actions={[
                    { label: 'View Request', icon: Eye, tone: 'sky', onClick: () => setViewedId(row.id) },
                    isPending(row) && { label: 'Approve', icon: CheckCircle2, onClick: () => setApproveTargets([row]) },
                    isPending(row) && { label: 'Reject', icon: XCircle, tone: 'rose', onClick: () => reject(row) },
                    row.state === 'invoice_ready' && {
                      label: 'Generate Invoice',
                      icon: FileText,
                      tone: 'amber',
                      onClick: () => navigate('/superadmin/finance?tab=ready'),
                    },
                  ]}
                />
              </div>
            ),
          },
        ]}
      />

      <RequestDetailsModal
        request={viewed}
        showBusiness
        onClose={() => setViewedId(null)}
        actions={
          isPending(viewed) ? (
            <>
              <Button variant="danger-outline" leftIcon={<XCircle className="icon-md" />} onClick={() => reject(viewed)}>
                Reject
              </Button>
              <Button leftIcon={<CheckCircle2 className="icon-md" />} onClick={() => dispatch(approveSubscriptionRequest(viewed.id))}>
                Approve
              </Button>
            </>
          ) : (
            viewed?.state === 'accepted' && (
              <Button leftIcon={<FileText className="icon-md" />} onClick={() => moveToInvoice(viewed)}>
                Move to Invoice
              </Button>
            )
          )
        }
      />

      <ConfirmDialog
        open={approveTargets.length > 0}
        onClose={() => setApproveTargets([])}
        onConfirm={() => {
          approveTargets.forEach((request) => dispatch(approveSubscriptionRequest(request.id)))
          setApproveTargets([])
          setSelectedIds([])
        }}
        title={approveTargets.length > 1 ? `Approve ${approveTargets.length} requests?` : 'Approve this request?'}
        description={
          approveTargets.length > 1
            ? 'Each business owner is notified. The plans start only after their invoices are paid.'
            : `${firstTarget?.business} asked for ${firstTarget?.plan} (${firstTarget?.cycle}). The plan starts only after the invoice is paid.`
        }
        confirmLabel="Approve"
        variant="primary"
      />

      <RejectReasonModal
        open={Boolean(rejectTarget)}
        title="Reject Plan Request"
        confirmLabel="Reject Request"
        placeholder="Explain why this request is rejected"
        onReject={(reason) => dispatch(rejectSubscriptionRequest(rejectTarget.id, reason))}
        onClose={() => setRejectTarget(null)}
      />
    </div>
  )
}
