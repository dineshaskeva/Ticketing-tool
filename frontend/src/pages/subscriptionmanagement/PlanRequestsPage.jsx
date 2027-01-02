import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Eye, Plus } from 'lucide-react'
import { Button, PlanBadge } from '@/components/elements'
import { PlanRequestModal } from '@/components/modals/subscriptionmanagement/PlanRequestModal'
import { RequestDetailsModal } from '@/components/modals/subscriptionmanagement/RequestDetailsModal'
import { BILLING_COLUMNS, BillingTable } from '@/components/tabs/BillingTable'
import { useCompanyBilling } from '@/hooks/useCompanyBilling'

export default function PlanRequestsPage() {
  const navigate = useNavigate()
  const requests = useCompanyBilling().requests.filter((r) => !r.isRenewal)
  const [viewedId, setViewedId] = useState(null)
  const viewed = requests.find((r) => r.id === viewedId)

  // ?plan=… opens the form with that plan chosen; an empty value opens it with none
  const [params, setParams] = useSearchParams()
  const planId = params.get('plan')
  const openInvoice = (invoice) => navigate(`/owner/billing/invoices?invoice=${encodeURIComponent(invoice.id)}`)

  return (
    <div className="stack-lg full-width">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">Plan Requests</h1>
          <p className="text-body text-muted mt-0-5">Request a plan and follow it from approval to activation.</p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setParams({ plan: '' }, { replace: true })}>
          Request a Plan
        </Button>
      </div>

      <BillingTable
        rows={requests}
        searchKeys={['plan', 'type', 'notes']}
        searchPlaceholder="Search plan or request type"
        emptyText="No plan requests yet. Use Request a Plan to send the first one."
        columns={[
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
          { key: 'type', label: 'Request Type', headerClassName: 'data-cell', className: 'data-cell' },
          BILLING_COLUMNS.cycle,
          BILLING_COLUMNS.amount,
          { ...BILLING_COLUMNS.date, label: 'Requested On' },
          BILLING_COLUMNS.status,
          { key: 'stage', label: 'Progress', headerClassName: 'data-cell', className: 'data-cell-secondary' },
          {
            key: 'action',
            label: 'Action',
            headerClassName: 'text-right data-cell',
            className: 'text-right nowrap data-cell',
            render: (row) => (
              <div className="inline-row-wide">
                <Button size="sm" variant="secondary" leftIcon={<Eye className="icon-sm" />} onClick={() => setViewedId(row.id)}>
                  View
                </Button>
                {row.invoice?.canPay && <Button size="sm" onClick={() => openInvoice(row.invoice)}>Pay Invoice</Button>}
              </div>
            ),
          },
        ]}
      />

      <RequestDetailsModal
        request={viewed}
        onClose={() => setViewedId(null)}
        actions={
          viewed?.invoice && (
            <Button onClick={() => openInvoice(viewed.invoice)}>
              {viewed.invoice.canPay ? 'View & Pay Invoice' : 'View Invoice'}
            </Button>
          )
        }
      />
      <PlanRequestModal open={planId !== null} initialPlanId={planId} onClose={() => setParams({}, { replace: true })} />
    </div>
  )
}
