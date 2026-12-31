import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Mail,
  MessageSquare,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  Share2,
  Trash2,
  Upload,
  User,
} from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { useToastStore } from '@/store/toastStore'

const COMPANY_SETTINGS_KEY = 'askeva-proforma-company-settings'
const PROFORMAS_KEY = 'askeva-proformas-v1'

export const DEFAULT_COMPANY_SETTINGS = {
  companyName: 'Askeva',
  logoUrl: '/askeva-logo.png',
  qrUrl: '',
  accountName: '',
  accountNumber: '',
  bankName: '',
  ifscCode: '',
  branch: '',
  upiId: '',
  address: 'GF6, Parsn Samurdhi mahal, Vilangudi, Madurai - 625018',
  phone: '0452-4987322',
  email: '',
  website: '',
  gstin: '',
  signOff: 'REGARDS,',
  footerNote: '',
}

export function loadCompanyProformaSettings() {
  try {
    const raw = localStorage.getItem(COMPANY_SETTINGS_KEY)
    if (!raw) return DEFAULT_COMPANY_SETTINGS
    return { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return DEFAULT_COMPANY_SETTINGS
  }
}

export function saveCompanyProformaSettings(cfg) {
  try {
    localStorage.setItem(COMPANY_SETTINGS_KEY, JSON.stringify(cfg))
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedProformas() {
  try {
    const raw = localStorage.getItem(PROFORMAS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveProformasList(list) {
  try {
    localStorage.setItem(PROFORMAS_KEY, JSON.stringify(list))
  } catch {
    // ignore
  }
}

function numberToIndianWords(num) {
  const n = Math.round(Number(num) || 0)
  if (n === 0) return 'Rupees Zero Only'
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ]
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  const twoDigits = (x) =>
    x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? ` ${ones[x % 10]}` : ''}`
  const threeDigits = (x) => {
    const h = Math.floor(x / 100)
    const r = x % 100
    return `${h ? `${ones[h]} Hundred` : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`
  }
  const crore = Math.floor(n / 10000000)
  const lakh = Math.floor((n % 10000000) / 100000)
  const thousand = Math.floor((n % 100000) / 1000)
  const rest = n % 1000
  const parts = []
  if (crore) parts.push(`${twoDigits(crore)} Crore`)
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`)
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`)
  if (rest) parts.push(threeDigits(rest))
  return `Rupees ${parts.join(' ')} Only`
}

function ProformaPreviewSheet({ doc, company }) {
  const items = Array.isArray(doc.items) ? doc.items : []
  const subtotal = items.reduce((s, it) => s + (Number(it.amount) || 0), 0)
  const discount = Number(doc.discount) || 0
  const taxable = Math.max(0, subtotal - discount)
  const taxPct = Number(doc.taxPercent) || 0
  const taxAmount = Math.round((taxable * taxPct) / 100)
  const grandTotal = taxable + taxAmount
  const headingSuffix = doc.heading?.trim() ? ` – ${doc.heading.trim().toUpperCase()}` : ''
  const hasBank = Boolean(
    company.accountName || company.accountNumber || company.bankName || company.ifscCode || company.upiId
  )

  return (
    <div className="proforma-invoice-studio-note-box">
      {/* Green angled header */}
      <div className="proforma-invoice-studio-bar">
        <div className="proforma-invoice-studio-block">
          {company.logoUrl ? (
            <img src={company.logoUrl} alt="Company Logo" className="proforma-invoice-studio-image" />
          ) : (
            <div className="proforma-invoice-studio-company-name-text">{company.companyName || 'Askeva'}</div>
          )}
        </div>
        <div
          className="proforma-invoice-studio-layer"
          style={{ clipPath: 'polygon(12% 0, 100% 0, 100% 65%, 0 100%)' }}
        />
      </div>

      <div className="proforma-invoice-studio-note-stack">
        <div className="align-end">
          <div className="proforma-invoice-studio-date-text">
            <div className="text-bold-strong">
              Date: {doc.dateDisplay || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
            <div className="proforma-invoice-studio-proforma-text">
              Proforma No: {doc.proformaNumber || 'ASK/PI/2026/001'}
            </div>
          </div>
        </div>

        <div className="stack-tight">
          <div className="text-bold-strong">To:</div>
          <div className="proforma-invoice-studio-customer-name-stack">
            <div className="text-bold-strong">{doc.customerName || 'Customer name'}</div>
            {(doc.billingAddress || '')
              .split('\n')
              .filter(Boolean)
              .map((line, i) => (
                <div key={i} className="text-body">
                  {line}
                </div>
              ))}
          </div>
        </div>

        <div className="proforma-invoice-studio-proforma-invoice-text">
          <span className="proforma-invoice-studio-proforma-invoice-label">
            PROFORMA INVOICE{headingSuffix}
          </span>
        </div>

        <table className="proforma-invoice-studio-description-table">
          <thead>
            <tr className="fill-primary">
              <th className="proforma-invoice-studio-table-heading">S.No</th>
              <th className="proforma-invoice-studio-description-table-heading">Description</th>
              <th className="proforma-invoice-studio-amount-table-heading">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx}>
                <td className="proforma-invoice-studio-description-table-heading">{idx + 1}.</td>
                <td className="proforma-invoice-studio-description-table-cell">
                  {it.description || 'Item description'}
                </td>
                <td className="proforma-invoice-studio-description-table-heading">
                  {(Number(it.amount) || 0).toLocaleString('en-IN')}/-
                </td>
              </tr>
            ))}
            {discount > 0 && (
              <tr>
                <td className="proforma-invoice-studio-table-cell" />
                <td className="proforma-invoice-studio-discount-table-cell">Discount</td>
                <td className="proforma-invoice-studio-table-cell-2">-{discount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            {taxPct > 0 && (
              <tr>
                <td className="proforma-invoice-studio-table-cell" />
                <td className="proforma-invoice-studio-discount-table-cell">
                  {doc.taxName || 'GST'} ({taxPct}%)
                </td>
                <td className="proforma-invoice-studio-table-cell-2">{taxAmount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            <tr className="proforma-invoice-studio-total-table-row">
              <td className="proforma-invoice-studio-total-table-cell" colSpan={2} align="center">
                TOTAL
              </td>
              <td className="proforma-invoice-studio-description-table-heading">
                {grandTotal.toLocaleString('en-IN')} /-
              </td>
            </tr>
          </tbody>
        </table>

        <div className="proforma-invoice-studio-text">({numberToIndianWords(grandTotal)})</div>

        {doc.note && (
          <div className="proforma-invoice-studio-note-panel">
            <strong>Note:</strong> {doc.note}
          </div>
        )}

        <div className="proforma-invoice-studio-qr-url-bar">
          <div className="stack-tight">
            <div className="proforma-invoice-studio-bank-details-text">Bank Details</div>
            {hasBank ? (
              <div className="proforma-invoice-studio-account-name-stack">
                {company.accountName && <div>Account Name: {company.accountName}</div>}
                {company.accountNumber && <div>Account No: {company.accountNumber}</div>}
                {company.bankName && <div>Bank: {company.bankName}</div>}
                {company.ifscCode && <div>IFSC: {company.ifscCode}</div>}
                {company.branch && <div>Branch: {company.branch}</div>}
                {company.upiId && <div>UPI ID: {company.upiId}</div>}
              </div>
            ) : (
              <div className="text-tiny-faint">Bank details not added.</div>
            )}
          </div>
          {company.qrUrl && (
            <img src={company.qrUrl} alt="Payment QR" className="proforma-invoice-studio-image-2" />
          )}
        </div>

        <div className="proforma-invoice-studio-address-stack">
          <div className="text-semibold-title">{company.signOff || 'REGARDS,'}</div>
          <div className="text-semibold-strong">{company.companyName || 'Askeva'}.</div>
          {company.address && <div className="proforma-invoice-studio-address-text">{company.address}</div>}
          {(company.phone || company.email || company.website || company.gstin) && (
            <div className="proforma-invoice-studio-text-2">
              {[company.phone, company.email, company.website, company.gstin ? `GSTIN: ${company.gstin}` : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
          {company.footerNote && <div className="proforma-invoice-studio-footer-note-text">{company.footerNote}</div>}
        </div>
      </div>
    </div>
  )
}

export function CompanySettingsModal({ open, onClose, settings, onSave }) {
  const [draft, setDraft] = useState(settings)
  const addToast = useToastStore((s) => s.addToast)

  const handleImageUpload = (field) => (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setDraft((prev) => ({ ...prev, [field]: reader.result }))
    reader.readAsDataURL(file)
  }

  const sampleDoc = {
    proformaNumber: 'ASK/PI/0000/001',
    dateDisplay: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }),
    heading: 'WEBSITE PURCHASE',
    customerName: 'Sample Customer,',
    billingAddress: 'No 7, Industrial Estate,\nMain Road,\nCity,\nTamil Nadu 600001.',
    items: [{ description: 'Website purchase (example.com)', amount: 2500 }],
    discount: 0,
    taxName: 'GST',
    taxPercent: 0,
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Company Settings"
      size="2xl"
      footer={
        <div className="proforma-invoice-studio-reset-defaults-bar">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="icon-sm" />}
            onClick={() => setDraft(DEFAULT_COMPANY_SETTINGS)}
          >
            Reset to defaults
          </Button>
          <div className="row">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              size="sm"
              leftIcon={<Save className="icon-sm" />}
              onClick={() => {
                onSave(draft)
                addToast({
                  title: `Saved ${draft.companyName || 'Company'}`,
                  message: 'Company branding and bank defaults updated.',
                  type: 'success',
                })
                onClose()
              }}
            >
              Save {draft.companyName || 'Askeva'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="proforma-invoice-studio-name-logo-qr-grid">
        {/* Left Form */}
        <div className="proforma-invoice-studio-name-logo-qr-stack">
          <div className="stack-sm">
            <h3 className="card-title">Name, logo &amp; QR code</h3>
            <div>
              <label className="proforma-invoice-studio-company-name-field-label">
                Company Name
              </label>
              <input
                type="text"
                value={draft.companyName}
                onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
            <div className="half-grid">
              <div className="stack-xs">
                <div className="caps-label-small">
                  Logo
                </div>
                <div className="proforma-invoice-studio-panel">
                  {draft.logoUrl ? (
                    <img src={draft.logoUrl} alt="Logo" className="proforma-invoice-studio-image-3" />
                  ) : (
                    <span className="text-small-faint">None</span>
                  )}
                </div>
                <div className="row-sm">
                  <label className="proforma-invoice-studio-upload-field-label">
                    <Upload className="icon-sm" /> Upload
                    <input type="file" accept="image/*" className="is-hidden" onChange={handleImageUpload('logoUrl')} />
                  </label>
                  {draft.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, logoUrl: '' })}
                      className="proforma-invoice-studio-draft-button"
                    >
                      <Trash2 className="icon-sm" />
                    </button>
                  )}
                </div>
              </div>

              <div className="stack-xs">
                <div className="caps-label-small">
                  Payment QR Code
                </div>
                <div className="proforma-invoice-studio-panel">
                  {draft.qrUrl ? (
                    <img src={draft.qrUrl} alt="QR" className="proforma-invoice-studio-image-3" />
                  ) : (
                    <span className="text-small-faint">None</span>
                  )}
                </div>
                <div className="row-sm">
                  <label className="proforma-invoice-studio-upload-field-label">
                    <Upload className="icon-sm" /> Upload
                    <input type="file" accept="image/*" className="is-hidden" onChange={handleImageUpload('qrUrl')} />
                  </label>
                  {draft.qrUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, qrUrl: '' })}
                      className="proforma-invoice-studio-draft-button"
                    >
                      <Trash2 className="icon-sm" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="proforma-invoice-studio-bank-details-stack">
            <h3 className="card-title">Bank details</h3>
            <div className="half-grid">
              {[
                ['accountName', 'Account Name'],
                ['accountNumber', 'Account Number'],
                ['bankName', 'Bank'],
                ['ifscCode', 'IFSC Code'],
                ['branch', 'Branch'],
                ['upiId', 'UPI ID'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="proforma-invoice-studio-company-name-field-label">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="proforma-invoice-studio-draft-input"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="proforma-invoice-studio-bank-details-stack">
            <h3 className="card-title">Contact &amp; footer</h3>
            <div>
              <label className="proforma-invoice-studio-company-name-field-label">
                Address
              </label>
              <input
                type="text"
                value={draft.address || ''}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
            <div className="half-grid">
              {[
                ['phone', 'Phone'],
                ['email', 'E-Mail'],
                ['website', 'Website'],
                ['gstin', 'GSTIN (Optional)'],
                ['signOff', 'Sign-Off'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="proforma-invoice-studio-company-name-field-label">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="proforma-invoice-studio-draft-input"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="proforma-invoice-studio-company-name-field-label">
                Footer Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. This is a proforma invoice, not a tax invoice."
                value={draft.footerNote || ''}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="proforma-invoice-studio-box">
          <div className="proforma-invoice-studio-block-2">
            <ProformaPreviewSheet doc={sampleDoc} company={draft} />
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function ProformaBuilderPage({
  companySettings,
  tenants = [],
  initialProforma = null,
  onBack,
  onSaved,
  onSendProforma,
}) {
  const addToast = useToastStore((s) => s.addToast)
  const [doc, setDoc] = useState(() =>
    initialProforma || {
      id: `pi-${Date.now()}`,
      proformaNumber: 'ASK/PI/2026/001',
      date: new Date().toISOString().slice(0, 10),
      heading: '',
      projectTenantId: '',
      customerName: '',
      billingAddress: '',
      items: [{ description: '', amount: 0 }],
      discount: 0,
      taxName: 'GST',
      taxPercent: 0,
      note: '',
      status: 'Saved',
      companyOverride: { ...companySettings },
    }
  )
  const [savedFlag, setSavedFlag] = useState(Boolean(initialProforma))
  const [openAcc, setOpenAcc] = useState('')
  const [sendOpen, setSendOpen] = useState(false)
  const [sendEmailOn, setSendEmailOn] = useState(true)
  const [sendToEmail, setSendToEmail] = useState('madhan.askeva@gmail.com')
  const [sendCc, setSendCc] = useState('')
  const [sendSubject, setSendSubject] = useState(
    `Proforma invoice ${doc.proformaNumber} – ${doc.companyOverride?.companyName || companySettings.companyName}`
  )
  const [sendWaOn, setSendWaOn] = useState(false)
  const [sendWaPhone, setSendWaPhone] = useState('919025614585')

  const subtotal = useMemo(
    () => (doc.items || []).reduce((s, it) => s + (Number(it.amount) || 0), 0),
    [doc.items]
  )
  const taxable = Math.max(0, subtotal - (Number(doc.discount) || 0))
  const total = taxable + Math.round((taxable * (Number(doc.taxPercent) || 0)) / 100)

  const handleSave = () => {
    const existing = loadSavedProformas()
    const payload = {
      ...doc,
      total,
      updatedAt: new Date().toISOString(),
    }
    const next = existing.some((x) => x.id === payload.id)
      ? existing.map((x) => (x.id === payload.id ? payload : x))
      : [payload, ...existing]
    saveProformasList(next)
    setSavedFlag(true)
    onSaved?.(next)
    addToast({ title: 'Proforma saved', message: `${doc.proformaNumber} saved.`, type: 'success' })
  }

  const effectiveCompany = doc.companyOverride || companySettings
  const previewDoc = {
    ...doc,
    dateDisplay: doc.date
      ? new Date(doc.date).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : '',
  }

  return (
    <div className="stack-md">
      {/* Top Action Bar (Image 5 style) */}
      <div className="proforma-invoice-studio-back-card">
        <div className="row-lg">
          <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="icon-sm" />} onClick={onBack}>
            Back
          </Button>
          <div>
            <div className="card-title">{doc.proformaNumber}</div>
            <div className="text-tiny-muted">
              {effectiveCompany.companyName} · {savedFlag ? 'Saved' : 'Draft'}
            </div>
          </div>
        </div>

        <div className="wrap-row">
          <Button variant="secondary" size="sm" leftIcon={<Save className="icon-sm" />} onClick={handleSave}>
            Save
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="icon-sm" />} onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Download className="icon-sm" />} onClick={() => window.print()}>
            Download PDF
          </Button>
          <Button size="sm" leftIcon={<Send className="icon-sm" />} onClick={() => setSendOpen(true)}>
            Send
          </Button>
        </div>
      </div>

      {/* Split Editor + Live Preview */}
      <div className="proforma-invoice-studio-invoice-details-grid">
        <div className="proforma-invoice-studio-invoice-details-stack">
          {/* Invoice details */}
          <div className="proforma-invoice-studio-invoice-details-card">
            <div className="card-title-row">
              <FileText className="icon-md-primary" />
              Invoice details
            </div>
            <div className="half-grid">
              <div>
                <label className="proforma-invoice-studio-proforma-number-field-label">
                  Proforma Number
                </label>
                <input
                  type="text"
                  value={doc.proformaNumber}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, proformaNumber: e.target.value })
                  }}
                  className="proforma-invoice-studio-draft-input"
                />
              </div>
              <div>
                <label className="proforma-invoice-studio-proforma-number-field-label">
                  Date
                </label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, date: e.target.value })
                  }}
                  className="proforma-invoice-studio-draft-input"
                />
              </div>
            </div>
            <div>
              <label className="proforma-invoice-studio-proforma-number-field-label">
                Heading — Printed after &ldquo;PROFORMA INVOICE –&rdquo;
              </label>
              <input
                type="text"
                placeholder="e.g. ADDITIONAL WORK"
                value={doc.heading}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, heading: e.target.value })
                }}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
            <div>
              <label className="proforma-invoice-studio-proforma-number-field-label">
                Business / Project (Optional)
              </label>
              <select
                value={doc.projectTenantId}
                onChange={(e) => {
                  const t = tenants.find((x) => x.id === e.target.value)
                  setSavedFlag(false)
                  setDoc({
                    ...doc,
                    projectTenantId: e.target.value,
                    customerName: t ? t.name : doc.customerName,
                    billingAddress: t ? `${t.ownerName}\n${t.location || ''}` : doc.billingAddress,
                  })
                }}
                className="proforma-invoice-studio-link-business-select"
              >
                <option value="">Link to a business</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Bill to */}
          <div className="proforma-invoice-studio-invoice-details-card">
            <div className="card-title-row">
              <User className="icon-md-primary" />
              Bill to
            </div>
            <div>
              <label className="proforma-invoice-studio-proforma-number-field-label">
                Customer Name
              </label>
              <input
                type="text"
                placeholder="e.g. Kongunadu Roadlines"
                value={doc.customerName}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, customerName: e.target.value })
                }}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
            <div>
              <label className="proforma-invoice-studio-proforma-number-field-label">
                Billing Address — One line per row
              </label>
              <textarea
                rows={3}
                placeholder="No 7, SIDCO Industrial Estate..."
                value={doc.billingAddress}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, billingAddress: e.target.value })
                }}
                className="proforma-invoice-studio-sidco-industrial-estate-textarea"
              />
            </div>
          </div>

          {/* Line items */}
          <div className="proforma-invoice-studio-invoice-details-card">
            <div className="proforma-invoice-studio-description-grid">
              <div className="proforma-invoice-studio-block-3">#</div>
              <div className="proforma-invoice-studio-description-block">Description</div>
              <div className="proforma-invoice-studio-amount-block">Amount (₹)</div>
            </div>
            {doc.items.map((it, idx) => (
              <div key={idx} className="proforma-invoice-studio-grid">
                <div className="proforma-invoice-studio-text-3">{idx + 1}</div>
                <input
                  type="text"
                  placeholder="What is being billed"
                  value={it.description}
                  onChange={(e) => {
                    const next = doc.items.map((x, i) =>
                      i === idx ? { ...x, description: e.target.value } : x
                    )
                    setSavedFlag(false)
                    setDoc({ ...doc, items: next })
                  }}
                  className="proforma-invoice-studio-what-being-billed-input"
                />
                <input
                  type="number"
                  value={it.amount}
                  onChange={(e) => {
                    const next = doc.items.map((x, i) =>
                      i === idx ? { ...x, amount: e.target.value } : x
                    )
                    setSavedFlag(false)
                    setDoc({ ...doc, items: next })
                  }}
                  className="proforma-invoice-studio-input"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (doc.items.length <= 1) return
                    setDoc({ ...doc, items: doc.items.filter((_, i) => i !== idx) })
                  }}
                  className="proforma-invoice-studio-button"
                >
                  <Trash2 className="icon-sm" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setDoc({ ...doc, items: [...doc.items, { description: '', amount: 0 }] })}
              className="proforma-invoice-studio-doc-button"
            >
              <Plus className="icon-sm" /> Add item
            </button>

            <div className="proforma-invoice-studio-discount-panel">
              <div className="proforma-invoice-studio-discount-grid">
                <div>
                  <label className="proforma-invoice-studio-discount-field-label">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    value={doc.discount}
                    onChange={(e) => setDoc({ ...doc, discount: e.target.value })}
                    className="proforma-invoice-studio-doc-input"
                  />
                </div>
                <div>
                  <label className="proforma-invoice-studio-discount-field-label">
                    Tax Name
                  </label>
                  <input
                    type="text"
                    value={doc.taxName}
                    onChange={(e) => setDoc({ ...doc, taxName: e.target.value })}
                    className="proforma-invoice-studio-doc-input"
                  />
                </div>
                <div>
                  <label className="proforma-invoice-studio-discount-field-label">
                    Tax %
                  </label>
                  <input
                    type="number"
                    value={doc.taxPercent}
                    onChange={(e) => setDoc({ ...doc, taxPercent: e.target.value })}
                    className="proforma-invoice-studio-doc-input"
                  />
                </div>
              </div>
              <div className="proforma-invoice-studio-subtotal-bar">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}/-</span>
              </div>
              <div className="proforma-invoice-studio-total-bar">
                <span>Total</span>
                <span>₹{total.toLocaleString('en-IN')}/-</span>
              </div>
            </div>

            <div>
              <label className="proforma-invoice-studio-proforma-number-field-label">
                Note on the document (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 50% advance before work starts."
                value={doc.note}
                onChange={(e) => setDoc({ ...doc, note: e.target.value })}
                className="proforma-invoice-studio-draft-input"
              />
            </div>
          </div>

          {/* Payment & Branding Accordions */}
          <div className="proforma-invoice-studio-box-2">
            {[
              ['bank', 'Bank details'],
              ['logo', 'Logo & QR code'],
              ['contact', 'Contact & footer'],
            ].map(([key, title]) => {
              const isOpen = openAcc === key
              return (
                <div key={key}>
                  <button
                    type="button"
                    onClick={() => setOpenAcc(isOpen ? '' : key)}
                    className="proforma-invoice-studio-open-acc-button"
                  >
                    {isOpen ? <ChevronDown className="icon-sm" /> : <ChevronRight className="icon-sm" />}
                    {title}
                  </button>
                  {isOpen && (
                    <div className="proforma-invoice-studio-stack">
                      {key === 'bank' && (
                        <div className="half-grid-tight">
                          <input
                            placeholder="Bank Name"
                            value={effectiveCompany.bankName || ''}
                            onChange={(e) =>
                              setDoc({
                                ...doc,
                                companyOverride: { ...effectiveCompany, bankName: e.target.value },
                              })
                            }
                            className="proforma-invoice-studio-bank-name-input"
                          />
                          <input
                            placeholder="UPI ID"
                            value={effectiveCompany.upiId || ''}
                            onChange={(e) =>
                              setDoc({
                                ...doc,
                                companyOverride: { ...effectiveCompany, upiId: e.target.value },
                              })
                            }
                            className="proforma-invoice-studio-bank-name-input"
                          />
                        </div>
                      )}
                      {key === 'logo' && <div>Uses company logo &amp; QR from Company Settings.</div>}
                      {key === 'contact' && (
                        <input
                          placeholder="Sign-off"
                          value={effectiveCompany.signOff || ''}
                          onChange={(e) =>
                            setDoc({
                              ...doc,
                              companyOverride: { ...effectiveCompany, signOff: e.target.value },
                            })
                          }
                          className="proforma-invoice-studio-sign-off-input"
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="proforma-invoice-studio-panel-2">
          <ProformaPreviewSheet doc={previewDoc} company={effectiveCompany} />
        </div>
      </div>

      {/* Send Proforma Modal (Image 6) */}
      <Modal
        open={sendOpen}
        onClose={() => setSendOpen(false)}
        title={`Send proforma ${doc.proformaNumber}`}
        size="md"
        footer={
          <div className="form-actions">
            <Button variant="secondary" onClick={() => setSendOpen(false)}>
              Cancel
            </Button>
            <Button
              leftIcon={<Send className="icon-sm" />}
              onClick={() => {
                setSendOpen(false)
                onSendProforma?.({
                  ...doc,
                  subtotal,
                  taxable,
                  total,
                  sendToEmail,
                })
                addToast({
                  title: `Proforma ${doc.proformaNumber} sent`,
                  message: sendEmailOn
                    ? `Dispatched to ${sendToEmail}`
                    : `Dispatched via WhatsApp (${sendWaPhone})`,
                  type: 'success',
                })
              }}
            >
              Send proforma
            </Button>
          </div>
        }
      >
        <div className="form-stack">
          <div className="proforma-invoice-studio-proforma-panel">
            <div className="row-lg">
              <div className="proforma-invoice-studio-icon-box">
                <FileText className="icon-md" />
              </div>
              <div>
                <div className="text-semibold-strong">
                  Proforma {doc.proformaNumber.replace(/\//g, '-')}.pdf
                </div>
                <div className="text-tiny-muted">PDF · 1 page</div>
              </div>
            </div>
            <div className="row-sm">
              <button
                type="button"
                onClick={() => window.print()}
                className="proforma-invoice-studio-button-2"
              >
                <Download className="proforma-invoice-studio-download-icon" />
              </button>
              <button
                type="button"
                onClick={() =>
                  addToast({ title: 'Share link copied', message: doc.proformaNumber, type: 'info' })
                }
                className="proforma-invoice-studio-button-2"
              >
                <Share2 className="proforma-invoice-studio-download-icon" />
              </button>
            </div>
          </div>

          {/* Email */}
          <div className="proforma-invoice-studio-mail-panel">
            <label className="proforma-invoice-studio-mail-field-label">
              <input
                type="checkbox"
                checked={sendEmailOn}
                onChange={(e) => setSendEmailOn(e.target.checked)}
                className="proforma-invoice-studio-send-email-input"
              />
              <Mail className="proforma-invoice-studio-mail-icon" />
              E-mail
            </label>
            {sendEmailOn && (
              <div className="proforma-invoice-studio-admin-box">
                <div className="proforma-invoice-studio-admin-row">
                  <span className="proforma-invoice-studio-label">From</span>
                  <span className="text-medium-weight-body">Admin</span>
                </div>
                <div className="proforma-invoice-studio-admin-row">
                  <span className="proforma-invoice-studio-label">To</span>
                  <input
                    type="email"
                    value={sendToEmail}
                    onChange={(e) => setSendToEmail(e.target.value)}
                    className="proforma-invoice-studio-send-email-input-2"
                  />
                </div>
                <div className="proforma-invoice-studio-admin-row">
                  <span className="proforma-invoice-studio-label">CC</span>
                  <input
                    type="text"
                    placeholder="Add CC — type an e-mail"
                    value={sendCc}
                    onChange={(e) => setSendCc(e.target.value)}
                    className="proforma-invoice-studio-add-cc-type-input"
                  />
                </div>
                <div className="proforma-invoice-studio-admin-row">
                  <span className="proforma-invoice-studio-label">Subject</span>
                  <input
                    type="text"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="proforma-invoice-studio-send-email-input-2"
                  />
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp */}
          <div className="proforma-invoice-studio-whats-app-panel">
            <label className="proforma-invoice-studio-mail-field-label">
              <input
                type="checkbox"
                checked={sendWaOn}
                onChange={(e) => setSendWaOn(e.target.checked)}
                className="proforma-invoice-studio-send-email-input"
              />
              <MessageSquare className="proforma-invoice-studio-mail-icon" />
              WhatsApp
            </label>
            {sendWaOn && (
              <input
                type="text"
                value={sendWaPhone}
                onChange={(e) => setSendWaPhone(e.target.value)}
                className="proforma-invoice-studio-draft-input"
              />
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
