import { useRef } from 'react'
import { Alert } from 'antd'
import { Printer } from 'lucide-react'
import { useSelector } from 'react-redux'
import { Badge, Button, Modal } from '@/components/elements'
import { PaymentProof } from '@/components/modals/subscriptionmanagement/ViewPaymentModal'
import { InvoiceSheet } from '@/components/tabs/InvoiceSheet'
import { loadCompanyProformaSettings } from '@/components/tabs/ProformaInvoiceStudio'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { printElement } from '@/utils/helpers/print'

/** The printed page of an invoice. Older invoices have no saved page, so it is made from their totals. */
function getDocument(invoice, tenant) {
  return {
    customerName: tenant?.name || invoice.business,
    attention: tenant?.ownerName,
    billingAddress: tenant?.location,
    heading: invoice.type,
    date: invoice.date,
    items: [{ description: `${invoice.plan} plan (${invoice.cycle})`, amount: invoice.subtotal ?? invoice.amount }],
    taxPercent: invoice.subtotal === undefined ? 0 : invoice.taxRate,
    ...invoice.document,
    proformaNumber: invoice.number,
    dueDate: invoice.dueDate,
    note: invoice.notes,
  }
}

function InvoiceView({ invoice, sheetRef }) {
  const tenant = useSelector((s) => s.platform.tenants.find((t) => t.id === invoice.tenantId))
  const { payment } = invoice
  const isProforma = invoice.status === 'Proforma' || invoice.number.includes('/PI/')
  const facts = [
    ['Status', <Badge key="status" tone={invoice.tone} dot>{invoice.status}</Badge>],
    ['Total', formatINR(invoice.amount)],
    ['Payment Ref', payment ? payment.reference || 'Recorded by ASKEVA' : 'Not paid yet'],
    ['Paid On', formatDate(payment?.date)],
  ]

  return (
    <div className="stack-md">
      {payment?.reason && <Alert type="error" showIcon title="Payment rejected" description={payment.reason} />}
      <dl className="invoice-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-small text-muted">{label}</dt>
            <dd className="detail-tile-value">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="table-scroll">
        <InvoiceSheet
          ref={sheetRef}
          kind={isProforma ? 'Proforma' : 'Invoice'}
          doc={getDocument(invoice, tenant)}
          company={{ ...loadCompanyProformaSettings(), ...invoice.document?.companyOverride }}
        />
      </div>
      <PaymentProof payment={payment} />
    </div>
  )
}

/** One invoice from useCompanyBilling with its payment. Give `onPay` to offer paying while it is unpaid. */
export function ViewInvoiceModal({ invoice, onClose, onPay }) {
  const sheetRef = useRef(null)
  return (
    <Modal
      open={Boolean(invoice)}
      onClose={onClose}
      title={`Invoice ${invoice?.number || ''}`}
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button variant="secondary" leftIcon={<Printer className="icon-md" />} onClick={() => printElement(sheetRef.current)}>
            Print / Save PDF
          </Button>
          {onPay && invoice?.canPay && <Button onClick={() => onPay(invoice)}>Pay Now</Button>}
        </>
      }
    >
      {invoice && <InvoiceView invoice={invoice} sheetRef={sheetRef} />}
    </Modal>
  )
}
