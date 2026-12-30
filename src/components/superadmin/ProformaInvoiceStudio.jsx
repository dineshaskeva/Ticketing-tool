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
    <div className="bg-white border border-slate-200 shadow-sm rounded-lg overflow-hidden text-slate-900 min-w-[500px]">
      {/* Green angled header */}
      <div className="relative h-20 flex items-center justify-between px-8 pt-3">
        <div className="z-10">
          {company.logoUrl ? (
            <img src={company.logoUrl} alt="Company Logo" className="h-11 w-auto object-contain" />
          ) : (
            <div className="text-lg font-extrabold text-brand-700">{company.companyName || 'Askeva'}</div>
          )}
        </div>
        <div
          className="absolute top-0 right-0 w-3/5 h-16 bg-brand-600"
          style={{ clipPath: 'polygon(12% 0, 100% 0, 100% 65%, 0 100%)' }}
        />
      </div>

      <div className="px-8 pb-8 space-y-5 text-xs">
        <div className="flex justify-end">
          <div className="text-right">
            <div className="font-bold text-slate-900">
              Date: {doc.dateDisplay || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
            <div className="text-[11px] text-slate-600 mt-0.5">
              Proforma No: {doc.proformaNumber || 'ASK/PI/2026/001'}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold text-slate-900">To:</div>
          <div className="pl-6 space-y-0.5">
            <div className="font-bold text-slate-900">{doc.customerName || 'Customer name'}</div>
            {(doc.billingAddress || '')
              .split('\n')
              .filter(Boolean)
              .map((line, i) => (
                <div key={i} className="text-slate-700">
                  {line}
                </div>
              ))}
          </div>
        </div>

        <div className="text-center pt-2">
          <span className="text-sm font-bold text-brand-700 underline underline-offset-4 tracking-wide">
            PROFORMA INVOICE{headingSuffix}
          </span>
        </div>

        <table className="w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-brand-600 text-white">
              <th className="py-2 px-3 border border-slate-300 w-14 text-center">S.No</th>
              <th className="py-2 px-3 border border-slate-300 text-center">Description</th>
              <th className="py-2 px-3 border border-slate-300 w-28 text-center">Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx}>
                <td className="py-2 px-3 border border-slate-300 text-center">{idx + 1}.</td>
                <td className="py-2 px-3 border border-slate-300 text-slate-700">
                  {it.description || 'Item description'}
                </td>
                <td className="py-2 px-3 border border-slate-300 text-center">
                  {(Number(it.amount) || 0).toLocaleString('en-IN')}/-
                </td>
              </tr>
            ))}
            {discount > 0 && (
              <tr>
                <td className="py-1.5 px-3 border border-slate-300" />
                <td className="py-1.5 px-3 border border-slate-300 text-right font-medium">Discount</td>
                <td className="py-1.5 px-3 border border-slate-300 text-center">-{discount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            {taxPct > 0 && (
              <tr>
                <td className="py-1.5 px-3 border border-slate-300" />
                <td className="py-1.5 px-3 border border-slate-300 text-right font-medium">
                  {doc.taxName || 'GST'} ({taxPct}%)
                </td>
                <td className="py-1.5 px-3 border border-slate-300 text-center">{taxAmount.toLocaleString('en-IN')}/-</td>
              </tr>
            )}
            <tr className="font-bold">
              <td className="py-2 px-3 border border-slate-300" colSpan={2} align="center">
                TOTAL
              </td>
              <td className="py-2 px-3 border border-slate-300 text-center">
                {grandTotal.toLocaleString('en-IN')} /-
              </td>
            </tr>
          </tbody>
        </table>

        <div className="italic text-[11px] text-slate-700">({numberToIndianWords(grandTotal)})</div>

        {doc.note && (
          <div className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded p-2.5">
            <strong>Note:</strong> {doc.note}
          </div>
        )}

        <div className="pt-2 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="font-bold underline text-slate-900">Bank Details</div>
            {hasBank ? (
              <div className="text-[11px] text-slate-700 space-y-0.5">
                {company.accountName && <div>Account Name: {company.accountName}</div>}
                {company.accountNumber && <div>Account No: {company.accountNumber}</div>}
                {company.bankName && <div>Bank: {company.bankName}</div>}
                {company.ifscCode && <div>IFSC: {company.ifscCode}</div>}
                {company.branch && <div>Branch: {company.branch}</div>}
                {company.upiId && <div>UPI ID: {company.upiId}</div>}
              </div>
            ) : (
              <div className="text-[11px] text-slate-400">Bank details not added.</div>
            )}
          </div>
          {company.qrUrl && (
            <img src={company.qrUrl} alt="Payment QR" className="w-20 h-20 object-contain border border-slate-200 rounded p-1" />
          )}
        </div>

        <div className="pt-4 space-y-0.5">
          <div className="font-semibold text-slate-800">{company.signOff || 'REGARDS,'}</div>
          <div className="font-semibold text-slate-900">{company.companyName || 'Askeva'}.</div>
          {company.address && <div className="text-[10px] text-slate-500 pt-2">{company.address}</div>}
          {(company.phone || company.email || company.website || company.gstin) && (
            <div className="text-[10px] text-slate-500">
              {[company.phone, company.email, company.website, company.gstin ? `GSTIN: ${company.gstin}` : '']
                .filter(Boolean)
                .join(' · ')}
            </div>
          )}
          {company.footerNote && <div className="text-[10px] text-slate-400 italic pt-1">{company.footerNote}</div>}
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
        <div className="flex flex-wrap items-center justify-between w-full gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => setDraft(DEFAULT_COMPANY_SETTINGS)}
          >
            Reset to defaults
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              size="sm"
              leftIcon={<Save className="w-3.5 h-3.5" />}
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 max-h-[72vh] overflow-hidden">
        {/* Left Form */}
        <div className="lg:col-span-6 overflow-y-auto pr-2 space-y-5 max-h-[68vh]">
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Name, logo &amp; QR code</h3>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={draft.companyName}
                onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Logo
                </div>
                <div className="h-20 rounded-xl border border-dashed border-slate-200 flex items-center justify-center bg-slate-50 p-2">
                  {draft.logoUrl ? (
                    <img src={draft.logoUrl} alt="Logo" className="max-h-14 object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">None</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload('logoUrl')} />
                  </label>
                  {draft.logoUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, logoUrl: '' })}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Payment QR Code
                </div>
                <div className="h-20 rounded-xl border border-dashed border-slate-200 flex items-center justify-center bg-slate-50 p-2">
                  {draft.qrUrl ? (
                    <img src={draft.qrUrl} alt="QR" className="max-h-14 object-contain" />
                  ) : (
                    <span className="text-xs text-slate-400">None</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <label className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload('qrUrl')} />
                  </label>
                  {draft.qrUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, qrUrl: '' })}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Bank details</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['accountName', 'Account Name'],
                ['accountNumber', 'Account Number'],
                ['bankName', 'Bank'],
                ['ifscCode', 'IFSC Code'],
                ['branch', 'Branch'],
                ['upiId', 'UPI ID'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Contact &amp; footer</h3>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Address
              </label>
              <input
                type="text"
                value={draft.address || ''}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['phone', 'Phone'],
                ['email', 'E-Mail'],
                ['website', 'Website'],
                ['gstin', 'GSTIN (Optional)'],
                ['signOff', 'Sign-Off'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Footer Note (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. This is a proforma invoice, not a tax invoice."
                value={draft.footerNote || ''}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Right Live Preview */}
        <div className="lg:col-span-6 min-w-0 overflow-y-auto overflow-x-hidden bg-slate-100 rounded-xl p-3 max-h-[68vh]">
          <div className="w-full min-w-0 [&_table]:table-fixed [&_table]:w-full [&_td]:break-words [&_th]:break-words">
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
    <div className="space-y-4">
      {/* Top Action Bar (Image 5 style) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />} onClick={onBack}>
            Back
          </Button>
          <div>
            <div className="text-sm font-bold text-slate-900">{doc.proformaNumber}</div>
            <div className="text-[11px] text-slate-500">
              {effectiveCompany.companyName} · {savedFlag ? 'Saved' : 'Draft'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" leftIcon={<Save className="w-3.5 h-3.5" />} onClick={handleSave}>
            Save
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="w-3.5 h-3.5" />} onClick={() => window.print()}>
            Print
          </Button>
          <Button variant="secondary" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={() => window.print()}>
            Download PDF
          </Button>
          <Button size="sm" leftIcon={<Send className="w-3.5 h-3.5" />} onClick={() => setSendOpen(true)}>
            Send
          </Button>
        </div>
      </div>

      {/* Split Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 space-y-4">
          {/* Invoice details */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="w-4 h-4 text-brand-600" />
              Invoice details
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                  Proforma Number
                </label>
                <input
                  type="text"
                  value={doc.proformaNumber}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, proformaNumber: e.target.value })
                  }}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, date: e.target.value })
                  }}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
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
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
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
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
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
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <User className="w-4 h-4 text-brand-600" />
              Bill to
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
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
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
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
                className="w-full p-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* Line items */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3.5">
            <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold uppercase text-slate-500">
              <div className="col-span-1">#</div>
              <div className="col-span-7">Description</div>
              <div className="col-span-4">Amount (₹)</div>
            </div>
            {doc.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-1 text-xs font-semibold text-slate-600">{idx + 1}</div>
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
                  className="col-span-7 h-9 px-3 rounded-xl border border-slate-200 text-xs"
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
                  className="col-span-3 h-9 px-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (doc.items.length <= 1) return
                    setDoc({ ...doc, items: doc.items.filter((_, i) => i !== idx) })
                  }}
                  className="col-span-1 p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setDoc({ ...doc, items: [...doc.items, { description: '', amount: 0 }] })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-dashed border-brand-400 text-xs font-semibold text-brand-700 hover:bg-brand-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add item
            </button>

            <div className="rounded-xl bg-amber-50/50 border border-slate-200 p-3.5 space-y-2.5 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    value={doc.discount}
                    onChange={(e) => setDoc({ ...doc, discount: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                    Tax Name
                  </label>
                  <input
                    type="text"
                    value={doc.taxName}
                    onChange={(e) => setDoc({ ...doc, taxName: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase text-slate-500 mb-1">
                    Tax %
                  </label>
                  <input
                    type="number"
                    value={doc.taxPercent}
                    onChange={(e) => setDoc({ ...doc, taxPercent: e.target.value })}
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-200">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900">
                <span>Total</span>
                <span>₹{total.toLocaleString('en-IN')}/-</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                Note on the document (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 50% advance before work starts."
                value={doc.note}
                onChange={(e) => setDoc({ ...doc, note: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* Payment & Branding Accordions */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100 overflow-hidden">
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
                    className="w-full px-5 py-3.5 flex items-center gap-2 text-xs font-bold text-slate-900 hover:bg-slate-50 cursor-pointer"
                  >
                    {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                    {title}
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-slate-600 space-y-2">
                      {key === 'bank' && (
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            placeholder="Bank Name"
                            value={effectiveCompany.bankName || ''}
                            onChange={(e) =>
                              setDoc({
                                ...doc,
                                companyOverride: { ...effectiveCompany, bankName: e.target.value },
                              })
                            }
                            className="h-8 px-2.5 rounded-lg border border-slate-200"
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
                            className="h-8 px-2.5 rounded-lg border border-slate-200"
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
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-200"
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
        <div className="xl:col-span-7 overflow-x-auto bg-slate-100 rounded-2xl p-4 border border-slate-200">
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSendOpen(false)}>
              Cancel
            </Button>
            <Button
              leftIcon={<Send className="w-3.5 h-3.5" />}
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
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-slate-900">
                  Proforma {doc.proformaNumber.replace(/\//g, '-')}.pdf
                </div>
                <div className="text-[11px] text-slate-500">PDF · 1 page</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="p-2 rounded-full border border-slate-200 hover:bg-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" />
              </button>
              <button
                type="button"
                onClick={() =>
                  addToast({ title: 'Share link copied', message: doc.proformaNumber, type: 'info' })
                }
                className="p-2 rounded-full border border-slate-200 hover:bg-white cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-slate-600" />
              </button>
            </div>
          </div>

          {/* Email */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2.5">
            <label className="flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={sendEmailOn}
                onChange={(e) => setSendEmailOn(e.target.checked)}
                className="rounded text-brand-600"
              />
              <Mail className="w-4 h-4 text-slate-700" />
              E-mail
            </label>
            {sendEmailOn && (
              <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
                <div className="px-3 py-2 flex items-center gap-3">
                  <span className="w-14 text-slate-500">From</span>
                  <span className="text-slate-700 font-medium">Admin</span>
                </div>
                <div className="px-3 py-2 flex items-center gap-3">
                  <span className="w-14 text-slate-500">To</span>
                  <input
                    type="email"
                    value={sendToEmail}
                    onChange={(e) => setSendToEmail(e.target.value)}
                    className="flex-1 text-slate-900 focus:outline-none"
                  />
                </div>
                <div className="px-3 py-2 flex items-center gap-3">
                  <span className="w-14 text-slate-500">CC</span>
                  <input
                    type="text"
                    placeholder="Add CC — type an e-mail"
                    value={sendCc}
                    onChange={(e) => setSendCc(e.target.value)}
                    className="flex-1 text-slate-700 focus:outline-none"
                  />
                </div>
                <div className="px-3 py-2 flex items-center gap-3">
                  <span className="w-14 text-slate-500">Subject</span>
                  <input
                    type="text"
                    value={sendSubject}
                    onChange={(e) => setSendSubject(e.target.value)}
                    className="flex-1 text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* WhatsApp */}
          <div className="rounded-xl border border-slate-200 p-3.5 space-y-2">
            <label className="flex items-center gap-2 font-bold text-slate-900 cursor-pointer">
              <input
                type="checkbox"
                checked={sendWaOn}
                onChange={(e) => setSendWaOn(e.target.checked)}
                className="rounded text-brand-600"
              />
              <MessageSquare className="w-4 h-4 text-slate-700" />
              WhatsApp
            </label>
            {sendWaOn && (
              <input
                type="text"
                value={sendWaPhone}
                onChange={(e) => setSendWaPhone(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            )}
          </div>
        </div>
      </Modal>
    </div>
  )
}
