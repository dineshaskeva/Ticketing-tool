import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, Eye, FileText, Wallet } from 'lucide-react'
import { Button, StatCard } from '@/components/elements'
import { UploadProofModal } from '@/components/modals/subscriptionmanagement/UploadProofModal'
import { ViewInvoiceModal } from '@/components/modals/subscriptionmanagement/ViewInvoiceModal'
import { BILLING_COLUMNS, BillingTable, INVOICE_PAYMENT_COLUMN } from '@/components/tabs/BillingTable'
import { useCompanyBilling } from '@/hooks/useCompanyBilling'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const sumOf = (rows) => rows.reduce((total, row) => total + row.amount, 0)

export default function InvoicesPage() {
  const { invoices } = useCompanyBilling()
  const [payTarget, setPayTarget] = useState(null)

  // ?invoice=… opens that invoice, so other pages can link to it
  const [params, setParams] = useSearchParams()
  const viewed = invoices.find((inv) => inv.id === params.get('invoice')) || null
  const closeInvoice = () => setParams({}, { replace: true })
  const payInvoice = (invoice) => {
    closeInvoice()
    setPayTarget(invoice)
  }

  const unpaid = invoices.filter((inv) => inv.canPay)
  const stats = [
    { title: 'To Pay', value: sumOf(unpaid), formatter: formatINR, icon: <Wallet className="icon-lg" />, tone: 'amber', subtitle: `${unpaid.length} invoice(s)` },
    { title: 'Under Verification', value: invoices.filter((i) => i.status === 'Under Verification').length, icon: <Clock className="icon-lg" />, tone: 'sky', subtitle: 'ASKEVA is checking' },
    { title: 'Total Paid', value: sumOf(invoices.filter((i) => i.status === 'Paid')), formatter: formatINR, icon: <CheckCircle2 className="icon-lg" />, tone: 'emerald', subtitle: 'All paid invoices' },
    { title: 'Invoices', value: invoices.length, icon: <FileText className="icon-lg" />, tone: 'indigo', subtitle: 'Issued to you' },
  ]

  return (
    <div className="stack-lg full-width">
      <div>
        <h1 className="page-title-small-bold">Invoices &amp; Payments</h1>
        <p className="text-body text-muted mt-0-5">
          Every invoice from ASKEVA with its plan and payment. Open one to view and pay it.
        </p>
      </div>

      <div className="grid-1 gap-4 stat-grid">
        {stats.map((stat, index) => <StatCard key={stat.title} {...stat} index={index} />)}
      </div>

      <BillingTable
        rows={invoices}
        searchKeys={['number', 'plan', 'type']}
        searchPlaceholder="Search invoice number or plan"
        emptyText="No invoices yet."
        columns={[
          { ...BILLING_COLUMNS.invoiceNumber, key: 'number', render: (row) => row.number },
          BILLING_COLUMNS.plan,
          { key: 'type', label: 'For', headerClassName: 'data-cell', className: 'data-cell-secondary' },
          BILLING_COLUMNS.cycle,
          BILLING_COLUMNS.amount,
          { ...BILLING_COLUMNS.date, label: 'Issued' },
          { ...BILLING_COLUMNS.date, key: 'dueDate', label: 'Due', render: (row) => formatDate(row.dueDate) },
          INVOICE_PAYMENT_COLUMN,
          BILLING_COLUMNS.status,
          {
            key: 'action',
            label: 'Action',
            headerClassName: 'text-right data-cell',
            className: 'text-right nowrap data-cell',
            render: (row) => (
              <div className="inline-row-wide">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Eye className="icon-sm" />}
                  onClick={() => setParams({ invoice: row.id }, { replace: true })}
                >
                  View
                </Button>
                {row.canPay && <Button size="sm" onClick={() => payInvoice(row)}>Pay</Button>}
              </div>
            ),
          },
        ]}
      />

      <ViewInvoiceModal invoice={viewed} onClose={closeInvoice} onPay={payInvoice} />
      <UploadProofModal invoice={payTarget} onClose={() => setPayTarget(null)} />
    </div>
  )
}
