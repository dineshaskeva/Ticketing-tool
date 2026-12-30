import { CheckCircle2, Clock, Download, Printer } from 'lucide-react'
import { Button, Dropdown, Modal } from '@/components/ui'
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
        <div className="w-full flex items-center justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button variant="secondary" leftIcon={<Printer className="w-4 h-4" />} onClick={handlePrint}>
            Print
          </Button>
          <Dropdown
            align="right"
            trigger={
              <Button variant="primary" leftIcon={<Download className="w-4 h-4" />}>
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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
        {/* Top Brand & Invoice Meta */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-brand-600 tracking-tight">
              AskEva Ticketing Cloud
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              SaaS Subscription Billing · billing@askeva.app
            </p>
          </div>
          <div className="sm:text-right space-y-1">
            <span className="inline-flex px-2.5 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200 text-[11px] font-bold uppercase tracking-wider">
              TAX INVOICE
            </span>
            <div className="font-mono text-sm font-bold text-slate-900">{invoiceNo}</div>
            <div className="text-xs text-slate-500">Issued: {issuedDate}</div>
          </div>
        </div>

        {/* Billed To & Status */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1 text-xs text-slate-600">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              BILLED TO
            </div>
            <div className="text-sm font-bold text-slate-900">{businessName}</div>
            <div>{ownerEmail}</div>
            {address && address !== '—' && <div className="max-w-xs">{address}</div>}
            <div className="text-slate-500">GSTIN: {gstin}</div>
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              STATUS
            </div>
            {isPaid ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Paid
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5" /> {invoice.status || 'Pending'}
              </span>
            )}
          </div>
        </div>

        {/* Line Items Table */}
        <div className="rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="askeva-table-head border-b border-slate-200 text-slate-700 font-semibold">
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Cycle</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="text-slate-800">
                <td className="py-3.5 px-4 font-medium">{description}</td>
                <td className="py-3.5 px-4">{cycle}</td>
                <td className="py-3.5 px-4 text-right font-semibold">{formatINR(amount)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-64 space-y-2 text-xs">
            <div className="flex items-center justify-between text-slate-500 pb-2 border-b border-slate-100">
              <span>Subtotal</span>
              <span className="font-medium text-slate-800">{formatINR(amount)}</span>
            </div>
            <div className="flex items-center justify-between text-base font-bold pt-1">
              <span className="text-slate-900">Total</span>
              <span className="text-brand-600">{formatINR(amount)}</span>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  )
}
