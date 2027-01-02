import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { Badge, Button } from '@/components/elements'
import { ViewPaymentModal } from '@/components/modals/subscriptionmanagement/ViewPaymentModal'
import { BILLING_COLUMNS, BillingTable } from '@/components/tabs/BillingTable'
import { useCompanyBilling } from '@/hooks/useCompanyBilling'

export default function BillingHistoryPage() {
  const navigate = useNavigate()
  const { history } = useCompanyBilling()
  const [viewedPayment, setViewedPayment] = useState(null)

  return (
    <div className="stack-lg full-width">
      <div>
        <h1 className="page-title-small-bold">Billing History</h1>
        <p className="text-body text-muted mt-0-5">
          All your invoices and payments in one list, newest first, with the plan each one belongs to.
        </p>
      </div>

      <BillingTable
        rows={history}
        searchKeys={['invoiceNumber', 'reference', 'plan']}
        searchPlaceholder="Search invoice number, reference or plan"
        extraFilter={{ key: 'activity', label: 'Activity', allLabel: 'All Activity' }}
        emptyText="No billing history yet."
        columns={[
          BILLING_COLUMNS.date,
          {
            key: 'activity',
            label: 'Activity',
            headerClassName: 'data-cell',
            className: 'data-cell',
            render: (row) => <Badge tone={row.activity === 'Payment' ? 'indigo' : 'slate'}>{row.activity}</Badge>,
          },
          BILLING_COLUMNS.invoiceNumber,
          {
            key: 'reference',
            label: 'Transaction Ref',
            headerClassName: 'data-cell',
            className: 'data-cell-secondary nowrap',
            render: (row) => row.reference || <span className="text-faint">—</span>,
          },
          BILLING_COLUMNS.plan,
          BILLING_COLUMNS.cycle,
          BILLING_COLUMNS.amount,
          BILLING_COLUMNS.status,
          {
            key: 'action',
            label: 'Action',
            headerClassName: 'text-right data-cell',
            className: 'text-right nowrap data-cell',
            render: (row) => (
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Eye className="icon-sm" />}
                onClick={() =>
                  row.activity === 'Payment'
                    ? setViewedPayment(row)
                    : navigate(`/owner/billing/invoices?invoice=${encodeURIComponent(row.id)}`)
                }
              >
                View
              </Button>
            ),
          },
        ]}
      />

      <ViewPaymentModal payment={viewedPayment} onClose={() => setViewedPayment(null)} />
    </div>
  )
}
