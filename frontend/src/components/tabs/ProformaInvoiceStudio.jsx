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
import { Button, Modal } from '@/components/elements'
import { useDispatch } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'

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
    <div className="rounded-2-border overflow-hidden text-strong-2 bg-surface-shadow proforma-invoice-studio-note-box">
      {/* Green angled header */}
      <div className="row between anchor proforma-invoice-studio-bar">
        <div className="proforma-invoice-studio-block">
          {company.logoUrl ? (
            <img src={company.logoUrl} alt="Company Logo" className="fit-contain proforma-invoice-studio-image" />
          ) : (
            <div className="text-xl text-primary-dark extrabold">{company.companyName || 'Askeva'}</div>
          )}
        </div>
        <div
          className="absolute proforma-invoice-studio-layer"
          style={{ clipPath: 'polygon(12% 0, 100% 0, 100% 65%, 0 100%)' }}
        />
      </div>

      <div className="stack-lg text-small proforma-invoice-studio-note-stack">
        <div className="justify-end flex">
          <div className="text-right">
            <div className="bold text-strong-2">
              Date: {doc.dateDisplay || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
            <div className="text-11px mt-0-5-secondary">
              Proforma No: {doc.proformaNumber || 'ASK/PI/2026/001'}
            </div>
          </div>
        </div>

        <div className="stack-tight">
          <div className="bold text-strong-2">To:</div>
          <div className="stack-0-5 proforma-invoice-studio-customer-name-stack">
            <div className="bold text-strong-2">{doc.customerName || 'Customer name'}</div>
            {(doc.billingAddress || '')
              .split('\n')
              .filter(Boolean)
              .map((line, i) => (
                <div key={i} className="text-body-2">
                  {line}
                </div>
              ))}
          </div>
        </div>

        <div className="pt-2 text-center">
          <span className="text-body text-bold-primary-dark underline proforma-invoice-studio-proforma-invoice-label">
            PROFORMA INVOICE{headingSuffix}
          </span>
        </div>

        <table className="text-small full-width proforma-invoice-studio-description-table">
          <thead>
            <tr className="fill-primary">
              <th className="p-2x3-border-gray-300 text-center proforma-invoice-studio-table-heading">S.No</th>
              <th className="p-2x3-border-gray-300 text-center">Description</th>
              <th className="p-2x3-border-gray-300 text-center proforma-invoice-studio-amount-table-heading">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx}>
                <td className="p-2x3-border-gray-300 text-center">{idx + 1}.</td>
                <td className="text-body-2 p-2x3-border-gray-300">
                  {it.description || 'Item description'}
                </td>
                <td className="p-2x3-border-gray-300 text-center">
                  {(Number(it.amount) || 0).toLocaleString('en-IN')}/-
                </td>
              </tr>
            ))}
            {discount > 0 && (
              <tr>
                <td className="proforma-invoice-studio-table-cell" />
                <td className="text-right medium proforma-invoice-studio-discount-table-cell">Discount</td>
                <td className="text-center proforma-invoice-studio-table-cell-2">-{discount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            {taxPct > 0 && (
              <tr>
                <td className="proforma-invoice-studio-table-cell" />
                <td className="text-right medium proforma-invoice-studio-discount-table-cell">
                  {doc.taxName || 'GST'} ({taxPct}%)
                </td>
                <td className="text-center proforma-invoice-studio-table-cell-2">{taxAmount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            <tr className="bold">
              <td className="p-2x3-border-gray-300" colSpan={2} align="center">
                TOTAL
              </td>
              <td className="p-2x3-border-gray-300 text-center">
                {grandTotal.toLocaleString('en-IN')} /-
              </td>
            </tr>
          </tbody>
        </table>

        <div className="text-11px italic text-body-2">({numberToIndianWords(grandTotal)})</div>

        {doc.note && (
          <div className="text-11px p-2-5 bg-surface-muted-body rounded-1-border">
            <strong>Note:</strong> {doc.note}
          </div>
        )}

        <div className="row-top between gap-4 pt-2">
          <div className="stack-tight">
            <div className="bold text-strong-2 underline">Bank Details</div>
            {hasBank ? (
              <div className="stack-0-5 text-11px text-body-2">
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
            <img src={company.qrUrl} alt="Payment QR" className="p-1 rounded-1-border fit-contain proforma-invoice-studio-image-2" />
          )}
        </div>

        <div className="stack-0-5 pt-4">
          <div className="text-semibold-title">{company.signOff || 'REGARDS,'}</div>
          <div className="text-semibold text-strong-2">{company.companyName || 'Askeva'}.</div>
          {company.address && <div className="text-10px-muted pt-2">{company.address}</div>}
          {(company.phone || company.email || company.website || company.gstin) && (
            <div className="text-10px-muted">
              {[company.phone, company.email, company.website, company.gstin ? `GSTIN: ${company.gstin}` : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
          {company.footerNote && <div className="text-faint text-10px italic pad-top">{company.footerNote}</div>}
        </div>
      </div>
    </div>
  )
}

export function CompanySettingsModal({ open, onClose, settings, onSave }) {
  const dispatch = useDispatch()
  const [draft, setDraft] = useState(settings)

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
        <div className="row between wrap-gap-2 full-width">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="icon-sm" />}
            onClick={() => setDraft(DEFAULT_COMPANY_SETTINGS)}
          >
            Reset to defaults
          </Button>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              size="sm"
              leftIcon={<Save className="icon-sm" />}
              onClick={() => {
                onSave(draft)
                dispatch(addToast({
                  title: `Saved ${draft.companyName || 'Company'}`,
                  message: 'Company branding and bank defaults updated.',
                  type: 'success',
                }))
                onClose()
              }}
            >
              Save {draft.companyName || 'Askeva'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid-1 gap-5 overflow-hidden proforma-invoice-studio-name-logo-qr-grid">
        {/* Left Form */}
        <div className="stack-lg overflow-y-auto proforma-invoice-studio-name-logo-qr-stack">
          <div className="stack-sm">
            <h3 className="text-body bold text-strong-2">Name, logo &amp; QR code</h3>
            <div>
              <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                Company Name
              </label>
              <input
                type="text"
                value={draft.companyName}
                onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                className="input input-sm full-width"
              />
            </div>
            <div className="half-grid">
              <div className="stack-xs">
                <div className="text-11px text-muted text-semibold caps">
                  Logo
                </div>
                <div className="row border-border rounded-3 bg-surface-muted justify-center proforma-invoice-studio-panel">
                  {draft.logoUrl ? (
                    <img src={draft.logoUrl} alt="Logo" className="fit-contain proforma-invoice-studio-image-3" />
                  ) : (
                    <span className="text-small text-faint">None</span>
                  )}
                </div>
                <div className="row gap-1-5">
                  <label className="inline-row text-small rounded-2-border gap-1-medium-clickable text-body-2 proforma-invoice-studio-upload-field-label">
                    <Upload className="icon-sm" /> Upload
                    <input type="file" accept="image/*" className="is-hidden" onChange={handleImageUpload('logoUrl')} />
                  </label>
                  {draft.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, logoUrl: '' })}
                      className="p-1-5-rounded-2 text-muted hover-danger-600 clickable border"
                    >
                      <Trash2 className="icon-sm" />
                    </button>
                  )}
                </div>
              </div>

              <div className="stack-xs">
                <div className="text-11px text-muted text-semibold caps">
                  Payment QR Code
                </div>
                <div className="row border-border rounded-3 bg-surface-muted justify-center proforma-invoice-studio-panel">
                  {draft.qrUrl ? (
                    <img src={draft.qrUrl} alt="QR" className="fit-contain proforma-invoice-studio-image-3" />
                  ) : (
                    <span className="text-small text-faint">None</span>
                  )}
                </div>
                <div className="row gap-1-5">
                  <label className="inline-row text-small rounded-2-border gap-1-medium-clickable text-body-2 proforma-invoice-studio-upload-field-label">
                    <Upload className="icon-sm" /> Upload
                    <input type="file" accept="image/*" className="is-hidden" onChange={handleImageUpload('qrUrl')} />
                  </label>
                  {draft.qrUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, qrUrl: '' })}
                      className="p-1-5-rounded-2 text-muted hover-danger-600 clickable border"
                    >
                      <Trash2 className="icon-sm" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="stack-sm pt-3-border-top-light">
            <h3 className="text-body bold text-strong-2">Bank details</h3>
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
                  <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="input input-sm full-width"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="stack-sm pt-3-border-top-light">
            <h3 className="text-body bold text-strong-2">Contact &amp; footer</h3>
            <div>
              <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                Address
              </label>
              <input
                type="text"
                value={draft.address || ''}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="input input-sm full-width"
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
                  <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="input input-sm full-width"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                Footer Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. This is a proforma invoice, not a tax invoice."
                value={draft.footerNote || ''}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="input input-sm full-width"
              />
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="rounded-3 bg-surface-subtle can-shrink p-3 proforma-invoice-studio-box">
          <div className="full-width can-shrink proforma-invoice-studio-block-2">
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
  const dispatch = useDispatch()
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
    dispatch(addToast({ title: 'Proforma saved', message: `${doc.proformaNumber} saved.`, type: 'success' }))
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
      <div className="row rounded-4-border-80 between gap-3 wrap proforma-invoice-studio-back-card">
        <div className="row gap-3">
          <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="icon-sm" />} onClick={onBack}>
            Back
          </Button>
          <div>
            <div className="text-body bold text-strong-2">{doc.proformaNumber}</div>
            <div className="text-11px text-muted">
              {effectiveCompany.companyName} · {savedFlag ? 'Saved' : 'Draft'}
            </div>
          </div>
        </div>

        <div className="row wrap-gap-2">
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
      <div className="grid-1 gap-5 align-top proforma-invoice-studio-invoice-details-grid">
        <div className="stack-md proforma-invoice-studio-invoice-details-stack">
          {/* Invoice details */}
          <div className="p-5-bg-surface-shadow rounded-4-border-80 stack-form">
            <div className="row text-body gap-2-bold-strong">
              <FileText className="icon-md text-primary" />
              Invoice details
            </div>
            <div className="half-grid">
              <div>
                <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                  Proforma Number
                </label>
                <input
                  type="text"
                  value={doc.proformaNumber}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, proformaNumber: e.target.value })
                  }}
                  className="input input-sm full-width"
                />
              </div>
              <div>
                <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                  Date
                </label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, date: e.target.value })
                  }}
                  className="input input-sm full-width"
                />
              </div>
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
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
                className="input input-sm full-width"
              />
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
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
                className="input input-sm full-width"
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
          <div className="p-5-bg-surface-shadow rounded-4-border-80 stack-form">
            <div className="row text-body gap-2-bold-strong">
              <User className="icon-md text-primary" />
              Bill to
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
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
                className="input input-sm full-width"
              />
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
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
                className="input input-sm input-area full-width"
              />
            </div>
          </div>

          {/* Line items */}
          <div className="p-5-bg-surface-shadow rounded-4-border-80 stack-form">
            <div className="text-11px text-muted text-semibold gap-2 uppercase proforma-invoice-studio-description-grid">
              <div className="span-1">#</div>
              <div className="proforma-invoice-studio-description-block">Description</div>
              <div className="proforma-invoice-studio-amount-block">Amount (₹)</div>
            </div>
            {doc.items.map((it, idx) => (
              <div key={idx} className="gap-2 align-center grid proforma-invoice-studio-grid">
                <div className="text-small text-semibold text-secondary span-1">{idx + 1}</div>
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
                  className="input input-sm proforma-invoice-studio-what-being-billed-input"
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
                  className="input input-sm proforma-invoice-studio-input"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (doc.items.length <= 1) return
                    setDoc({ ...doc, items: doc.items.filter((_, i) => i !== idx) })
                  }}
                  className="delete-button span-1 p-1-5"
                >
                  <Trash2 className="icon-sm" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setDoc({ ...doc, items: [...doc.items, { description: '', amount: 0 }] })}
              className="inline-row text-small rounded-full border-secondary text-semibold proforma-invoice-studio-doc-button"
            >
              <Plus className="icon-sm" /> Add item
            </button>

            <div className="text-small-stack-2-5 rounded-3-border p-3-5 proforma-invoice-studio-discount-panel">
              <div className="gap-2 grid-cols-3">
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    value={doc.discount}
                    onChange={(e) => setDoc({ ...doc, discount: e.target.value })}
                    className="input input-sm full-width"
                  />
                </div>
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Tax Name
                  </label>
                  <input
                    type="text"
                    value={doc.taxName}
                    onChange={(e) => setDoc({ ...doc, taxName: e.target.value })}
                    className="input input-sm full-width"
                  />
                </div>
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Tax %
                  </label>
                  <input
                    type="number"
                    value={doc.taxPercent}
                    onChange={(e) => setDoc({ ...doc, taxPercent: e.target.value })}
                    className="input input-sm full-width"
                  />
                </div>
              </div>
              <div className="between text-secondary pad-top flex border-top">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}/-</span>
              </div>
              <div className="text-body between bold text-strong-2 flex">
                <span>Total</span>
                <span>₹{total.toLocaleString('en-IN')}/-</span>
              </div>
            </div>

            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                Note on the document (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 50% advance before work starts."
                value={doc.note}
                onChange={(e) => setDoc({ ...doc, note: e.target.value })}
                className="input input-sm full-width"
              />
            </div>
          </div>

          {/* Payment & Branding Accordions */}
          <div className="divided-list table-card">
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
                    className="row text-small gap-2-bold-strong full-width clickable proforma-invoice-studio-open-acc-button"
                  >
                    {isOpen ? <ChevronDown className="icon-sm" /> : <ChevronRight className="icon-sm" />}
                    {title}
                  </button>
                  {isOpen && (
                    <div className="stack-xs text-small text-secondary pb-4 proforma-invoice-studio-stack">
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
                            className="input input-sm"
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
                            className="input input-sm"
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
                          className="input input-sm full-width"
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
        <div className="rounded-4-border p-4 table-scroll bg-surface-subtle proforma-invoice-studio-panel-2">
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
          <div className="justify-end flex-gap-2">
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
                dispatch(addToast({
                  title: `Proforma ${doc.proformaNumber} sent`,
                  message: sendEmailOn
                    ? `Dispatched to ${sendToEmail}`
                    : `Dispatched via WhatsApp (${sendWaPhone})`,
                  type: 'success',
                }))
              }}
            >
              Send proforma
            </Button>
          </div>
        }
      >
        <div className="stack-md text-small">
          <div className="row rounded-3-border between bg-surface-muted-70 p-3">
            <div className="row gap-3">
              <div className="row size-9-justify-center bg-danger-50 text-danger-600 rounded-2 proforma-invoice-studio-icon-box">
                <FileText className="icon-md" />
              </div>
              <div>
                <div className="text-semibold text-strong-2">
                  Proforma {doc.proformaNumber.replace(/\//g, '-')}.pdf
                </div>
                <div className="text-11px text-muted">PDF · 1 page</div>
              </div>
            </div>
            <div className="row gap-1-5">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-full clickable border p-2 proforma-invoice-studio-button-2"
              >
                <Download className="icon-sm text-secondary" />
              </button>
              <button
                type="button"
                onClick={() =>
                  dispatch(addToast({ title: 'Share link copied', message: doc.proformaNumber, type: 'info' }))
                }
                className="rounded-full clickable border p-2 proforma-invoice-studio-button-2"
              >
                <Share2 className="icon-sm text-secondary" />
              </button>
            </div>
          </div>

          {/* Email */}
          <div className="stack-sm-tight rounded-3 p-3-5 border-success-200 proforma-invoice-studio-mail-panel">
            <label className="row gap-2-bold-strong clickable">
              <input
                type="checkbox"
                checked={sendEmailOn}
                onChange={(e) => setSendEmailOn(e.target.checked)}
                className="text-primary rounded-1"
              />
              <Mail className="icon-md text-body-2" />
              E-mail
            </label>
            {sendEmailOn && (
              <div className="divided-list rounded-3-border bg-surface">
                <div className="row gap-3 p-2x3">
                  <span className="text-muted proforma-invoice-studio-label">From</span>
                  <span className="medium text-body-2">Admin</span>
                </div>
                <div className="row gap-3 p-2x3">
                  <span className="text-muted proforma-invoice-studio-label">To</span>
                  <input
                    type="email"
                    value={sendToEmail}
                    onChange={(e) => setSendToEmail(e.target.value)}
                    className="fill-space text-strong-2 focus-no-outline"
                  />
                </div>
                <div className="row gap-3 p-2x3">
                  <span className="text-muted proforma-invoice-studio-label">CC</span>
                  <input
                    type="text"
                    placeholder="Add CC — type an e-mail"
                    value={sendCc}
                    onChange={(e) => setSendCc(e.target.value)}
                    className="fill-space text-body-2 focus-no-outline"
                  />
                </div>
                <div className="row gap-3 p-2x3">
                  <span className="text-muted proforma-invoice-studio-label">Subject</span>
                  <input
                    type="text"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="fill-space text-strong-2 focus-no-outline"
                  />
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp */}
          <div className="stack-xs rounded-3-border p-3-5">
            <label className="row gap-2-bold-strong clickable">
              <input
                type="checkbox"
                checked={sendWaOn}
                onChange={(e) => setSendWaOn(e.target.checked)}
                className="text-primary rounded-1"
              />
              <MessageSquare className="icon-md text-body-2" />
              WhatsApp
            </label>
            {sendWaOn && (
              <input
                type="text"
                value={sendWaPhone}
                onChange={(e) => setSendWaPhone(e.target.value)}
                className="input input-sm full-width"
              />
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
