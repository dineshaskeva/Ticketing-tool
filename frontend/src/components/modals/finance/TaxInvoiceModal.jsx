import { CheckCircle2, Clock, Download, Printer } from 'lucide-react'
import { Button, Dropdown, Modal, Table } from '@/components/elements'
import { formatINR } from '@/utils/helpers/formatters'

export function TaxInvoiceModal({ open, onClose, invoice, tenant = null }) {
  if (!invoice) return null

  const invoiceNo = invoice.id || 'INV-0001'
  const issuedDate = invoice.date || invoice.createdAt?.slice(0, 10) || '—'
  const businessName = invoice.business || tenant?.name || 'Organization'
  const ownerEmail = tenant?.ownerEmail || invoice.email || '—'
  const address = tenant?.location || invoice.location || '—'
  const gstin = tenant?.gstin || invoice.gstin || '—'
  const isPaid = String(invoice.status).toLowerCase() === 'paid'
  const description = invoice.plan
    ? `${invoice.plan} Subscription`
    : 'Business Subscription'
  const cycle = invoice.cycle || 'Monthly'
  const amount = Number(invoice.amount || 0)

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadCsv = () => {
    const header = ['InvoiceNo', 'IssuedDate', 'Business', 'Email', 'GSTIN', 'Description', 'Cycle', 'Amount', 'Status']
    const row = [
      invoiceNo,
      issuedDate,
      `"${businessName.replace(/"/g, '""')}"`,
      ownerEmail,
      gstin,
      `"${description.replace(/"/g, '""')}"`,
      cycle,
      amount,
      invoice.status || 'Paid',
    ]
    const csv = [header.join(','), row.join(',')].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${invoiceNo}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDownloadHtml = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Tax Invoice - ${invoiceNo}</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:32px;color:#0f172a}h1{color:#16a34a;margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:left}th{background:#f0fdf4}</style>
      </head><body>
      <h1>AskEva Ticketing Cloud</h1>
      <p>SaaS Subscription Billing &bull; billing@askeva.app</p>
      <hr/>
      <p><strong>Tax Invoice:</strong> ${invoiceNo} &nbsp;|&nbsp; <strong>Issued:</strong> ${issuedDate} &nbsp;|&nbsp; <strong>Status:</strong> ${invoice.status}</p>
      <p><strong>Billed To:</strong><br/>${businessName}<br/>${ownerEmail}<br/>${address}<br/>GSTIN: ${gstin}</p>
      <table><thead><tr><th>Description</th><th>Cycle</th><th>Amount</th></tr></thead>
      <tbody><tr><td>${description}</td><td>${cycle}</td><td>${formatINR(amount)}</td></tr></tbody></table>
      <p style="text-align:right;font-size:18px;font-weight:700;color:#16a34a">Total: ${formatINR(amount)}</p>
      </body></html>`
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${invoiceNo}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Tax Invoice — ${invoiceNo}`}
      size="lg"
      footer={
        <div className="row justify-end full-width gap-2-5">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" leftIcon={<Printer className="icon-md" />} onClick={handlePrint}>
            Print
          </Button>
          <Dropdown
            align="right"
            trigger={
              <Button variant="primary" leftIcon={<Download className="icon-md" />}>
                Download
              </Button>
            }
            items={[
              { key: 'html', label: 'Download Invoice (HTML)', onClick: handleDownloadHtml },
              { key: 'csv', label: 'Download Summary (CSV)', onClick: handleDownloadCsv },
            ]}
          />
        </div>
      }
    >
      <div className="stack-xl rounded-4-border p-6 bg-surface">
        {/* Top Brand & Invoice Meta */}
        <div className="stack-column-gap-4 between border-bottom-light tax-invoice-modal-ask-eva-ticketing-column">
          <div>
            <h2 className="text-primary bold tracking-0-025em tax-invoice-modal-ask-eva-ticketing-heading">
              AskEva Ticketing Cloud
            </h2>
            <p className="text-small text-muted mt-1">
              SaaS Subscription Billing · billing@askeva.app
            </p>
          </div>
          <div className="stack-tight tax-invoice-modal-tax-invoice-stack">
            <span className="text-11px text-bold-primary-dark caps inline-flex bg-primary-50 tax-invoice-modal-tax-invoice-label">
              TAX INVOICE
            </span>
            <div className="text-body mono-bold text-strong-2">{invoiceNo}</div>
            <div className="text-small text-muted">Issued: {issuedDate}</div>
          </div>
        </div>

        {/* Billed To & Status */}
        <div className="stack-column-gap-4 between tax-invoice-modal-billed-column">
          <div className="stack-tight text-small text-secondary">
            <div className="text-tiny-faint bold caps">
              BILLED TO
            </div>
            <div className="text-body bold text-strong-2">{businessName}</div>
            <div>{ownerEmail}</div>
            {address && address !== '—' && <div className="tax-invoice-modal-address-block">{address}</div>}
            <div className="text-muted">GSTIN: {gstin}</div>
          </div>

          <div className="field-stack tax-invoice-modal-status-stack">
            <div className="text-tiny-faint bold caps">
              STATUS
            </div>
            {isPaid ? (
              <span className="inline-row text-small rounded-full text-semibold text-success-700 tax-invoice-modal-paid-label">
                <CheckCircle2 className="icon-sm" /> Paid
              </span>
            ) : (
              <span className="inline-row text-small rounded-full text-semibold gap-1-warning-700 tax-invoice-modal-status-label">
                <Clock className="icon-sm" /> {invoice.status || 'Pending'}
              </span>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="rounded-3-border overflow-hidden">
          <Table
            columns={[
              { key: 'description', label: 'Description', headerClassName: 'data-cell-compact', className: 'medium data-cell' },
              { key: 'cycle', label: 'Cycle', headerClassName: 'data-cell-compact', className: 'data-cell' },
              {
                key: 'amount',
                label: 'Amount',
                headerClassName: 'text-right data-cell-compact',
                className: 'text-right text-semibold data-cell',
                render: (row) => formatINR(row.amount),
              },
            ]}
            data={[{ id: 'line-1', description, cycle, amount }]}
            headerRowClassName="tax-invoice-modal-description-table-row askeva-table-head"
            className="text-small text-title"
          />
        </div>

        {/* Totals */}
        <div className="justify-end flex">
          <div className="stack-xs text-small full-width tax-invoice-modal-subtotal-stack">
            <div className="row text-muted between border-bottom-light pb-2">
              <span>Subtotal</span>
              <span className="medium text-title">{formatINR(amount)}</span>
            </div>
            <div className="row text-large between bold pad-top">
              <span className="text-strong">Total</span>
              <span className="text-primary">{formatINR(amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
