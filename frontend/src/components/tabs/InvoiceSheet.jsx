import { forwardRef } from 'react'
import { Table } from '@/components/elements'
import { getInvoiceTotals, numberToIndianWords } from '@/utils/entities/invoiceUtils'
import { cn } from '@/utils/helpers/cn'
import { formatLongDate } from '@/utils/helpers/formatters'

const formatAmount = (value) => `${(Number(value) || 0).toLocaleString('en-IN')}/-`

/** Logo on the left, angled green shape with a dark edge on the right. */
function SheetHeader({ company }) {
  return (
    <div className="invoice-sheet-header">
      <svg viewBox="0 0 890 135" className="invoice-sheet-shape" aria-hidden="true">
        <polygon className="invoice-sheet-shape-dark" points="353,0 400,0 410,52 376,46" />
        <polygon className="invoice-sheet-shape-dark" points="735,90 890,66 890,103" />
        <polygon className="invoice-sheet-shape-green" points="372,0 890,0 890,70 410,131" />
      </svg>
      {company.logoUrl ? (
        <img src={company.logoUrl} alt={`${company.companyName} logo`} className="invoice-sheet-logo" />
      ) : (
        <strong className="invoice-sheet-logo invoice-sheet-logo-text">{company.companyName}</strong>
      )}
    </div>
  )
}

/** The invoice as a white paper page, the same in light and dark mode. `kind`: Proforma or Invoice. */
export const InvoiceSheet = forwardRef(function InvoiceSheet({ doc, company, kind = 'Proforma' }, ref) {
  const { items, subtotal, discount, taxPercent, taxAmount, total } = getInvoiceTotals(doc)
  const bank = [
    ['Account Name', company.accountName],
    ['Account No', company.accountNumber],
    ['Bank', company.bankName],
    ['IFSC', company.ifscCode],
    ['Branch', company.branch],
    ['UPI ID', company.upiId],
  ].filter(([, value]) => value)
  const contact = [company.phone, company.email, company.website, company.gstin && `GSTIN: ${company.gstin}`].filter(Boolean)
  const extras = [
    (discount > 0 || taxPercent > 0) && { id: 'subtotal', description: 'Subtotal', amount: formatAmount(subtotal) },
    discount > 0 && { id: 'discount', description: 'Discount', amount: `- ${formatAmount(discount)}` },
    taxPercent > 0 && { id: 'tax', description: `${doc.taxName || 'GST'} (${taxPercent}%)`, amount: formatAmount(taxAmount) },
    { id: 'total', isTotal: true, description: 'TOTAL', amount: formatAmount(total) },
  ].filter(Boolean)

  return (
    <article className="invoice-sheet" ref={ref}>
      <SheetHeader company={company} />

      <div className="invoice-sheet-body">
        <div className="invoice-sheet-meta">
          <strong className="invoice-sheet-date">Date: {formatLongDate(doc.date)}</strong>
          <div>{kind} No: {doc.proformaNumber}</div>
          {doc.dueDate && <div>Due Date: {formatLongDate(doc.dueDate)}</div>}
        </div>

        <div>
          <strong>To:</strong>
          <div className="invoice-sheet-customer">
            <strong className="invoice-sheet-name">{doc.customerName || 'Customer name'},</strong>
            {doc.attention && <div>Attn: {doc.attention}</div>}
            <div className="invoice-sheet-address">{doc.billingAddress}</div>
          </div>
        </div>

        <h2 className="invoice-sheet-title">
          {kind === 'Proforma' ? 'PROFORMA INVOICE' : 'INVOICE'}
          {doc.heading?.trim() && ` – ${doc.heading.trim().toUpperCase()}`}
        </h2>

        <Table
          className="invoice-sheet-table"
          data={[
            ...items.map((item, index) => ({
              id: `item-${index}`,
              no: index + 1,
              description: item.description || 'Item description',
              amount: formatAmount(item.amount),
            })),
            ...extras,
          ]}
          rowClassName={(row) => cn(row.isTotal && 'invoice-sheet-total')}
          columns={[
            {
              key: 'no',
              label: 'S.No',
              headerClassName: 'invoice-sheet-no',
              className: (row) => (row.no ? 'invoice-sheet-no' : 'invoice-sheet-extra'),
              cellProps: (row) => (row.no ? {} : { colSpan: 2 }),
              render: (row) => row.no || row.description,
            },
            { key: 'description', label: 'Description', cellProps: (row) => (row.no ? {} : { colSpan: 0 }) },
            { key: 'amount', label: 'Amount (₹)', headerClassName: 'invoice-sheet-amount', className: 'invoice-sheet-amount' },
          ]}
        />
        <em>({numberToIndianWords(total)})</em>

        {doc.note && <p className="invoice-sheet-note"><strong>Note:</strong> {doc.note}</p>}

        <div className="invoice-sheet-bank">
          <div>
            <strong className="invoice-sheet-bank-title">Bank Details</strong>
            {bank.length > 0
              ? bank.map(([label, value]) => <div key={label}>{label}: {value}</div>)
              : <div className="invoice-sheet-faint">Bank details not added.</div>}
          </div>
          {company.qrUrl && <img src={company.qrUrl} alt="Payment QR code" className="invoice-sheet-qr" />}
        </div>

        <div>
          <div>{company.signOff || 'REGARDS,'}</div>
          <strong>{company.companyName}.</strong>
        </div>
      </div>

      <footer className="invoice-sheet-footer">
        {company.address && <div>{company.address}</div>}
        {contact.length > 0 && <div>{contact.join(' · ')}</div>}
        {company.footerNote && <em>{company.footerNote}</em>}
      </footer>
    </article>
  )
})
