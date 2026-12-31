import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Plus,
  Printer,
  Save,
  Send,
  Trash2,
  User,
} from 'lucide-react'
import { Button, Input, Select, Table, Textarea } from '@/components/elements'
import { useDispatch } from 'react-redux'
import { addToast } from '@/redux/slices/toastsSlice'
import { safeRead, safeWrite, STORAGE_KEYS } from '@/store/storageService'
import { SendProformaModal } from '@/components/modals/finance/SendProformaModal'
import { cn } from '@/utils/helpers/cn'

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
  return { ...DEFAULT_COMPANY_SETTINGS, ...safeRead(STORAGE_KEYS.PROFORMA_SETTINGS, {}) }
}

export function saveCompanyProformaSettings(cfg) {
  safeWrite(STORAGE_KEYS.PROFORMA_SETTINGS, cfg)
}

export function loadSavedProformas() {
  const saved = safeRead(STORAGE_KEYS.PROFORMAS, [])
  return Array.isArray(saved) ? saved : []
}

export function saveProformasList(list) {
  safeWrite(STORAGE_KEYS.PROFORMAS, list)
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

export function ProformaPreviewSheet({ doc, company }) {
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

        <Table
          columns={[
            {
              key: 'no',
              label: 'S.No',
              headerClassName: 'p-2x3-border-gray-300 text-center proforma-invoice-studio-table-heading',
              className: 'p-2x3-border-gray-300 text-center',
              cellProps: (row) => (row.isTotal ? { colSpan: 2 } : {}),
              render: (row) => (row.isTotal ? 'TOTAL' : row.no),
            },
            {
              key: 'description',
              label: 'Description',
              headerClassName: 'p-2x3-border-gray-300 text-center',
              className: (row) => cn('p-2x3-border-gray-300', row.isExtra ? 'text-right medium' : 'text-body-2'),
              cellProps: (row) => (row.isTotal ? { colSpan: 0 } : {}),
            },
            {
              key: 'amount',
              label: 'Amount',
              headerClassName: 'p-2x3-border-gray-300 text-center proforma-invoice-studio-amount-table-heading',
              className: 'p-2x3-border-gray-300 text-center',
            },
          ]}
          data={[
            ...items.map((it, idx) => ({
              id: `item-${idx}`,
              no: `${idx + 1}.`,
              description: it.description || 'Item description',
              amount: `${(Number(it.amount) || 0).toLocaleString('en-IN')}/-`,
            })),
            ...(discount > 0
              ? [{ id: 'discount', isExtra: true, description: 'Discount', amount: `-${discount.toLocaleString('en-IN')}/-` }]
              : []),
            ...(taxPct > 0
              ? [
                  {
                    id: 'tax',
                    isExtra: true,
                    description: `${doc.taxName || 'GST'} (${taxPct}%)`,
                    amount: `${taxAmount.toLocaleString('en-IN')}/-`,
                  },
                ]
              : []),
            { id: 'total', isTotal: true, amount: `${grandTotal.toLocaleString('en-IN')} /-` },
          ]}
          headerRowClassName="fill-primary"
          rowClassName={(row) => (row.isTotal ? 'bold' : '')}
          className="text-small proforma-invoice-studio-description-table"
        />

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
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="icon-sm" />}
            onClick={() => window.print()}
          >
            Print
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="icon-sm" />}
            onClick={() => window.print()}
          >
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
                <Input
                  bare
                  size="small"
                  value={doc.proformaNumber}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, proformaNumber: e.target.value })
                  }}
                  className="full-width"
                />
              </div>
              <div>
                <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                  Date
                </label>
                <Input
                  bare
                  size="small"
                  type="date"
                  value={doc.date}
                  onChange={(e) => {
                    setSavedFlag(false)
                    setDoc({ ...doc, date: e.target.value })
                  }}
                  className="full-width"
                />
              </div>
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                Heading — Printed after &ldquo;PROFORMA INVOICE –&rdquo;
              </label>
              <Input
                bare
                size="small"
                placeholder="e.g. ADDITIONAL WORK"
                value={doc.heading}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, heading: e.target.value })
                }}
                className="full-width"
              />
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                Business / Project (Optional)
              </label>
              <Select
                bare
                size="small"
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
                className="full-width"
              >
                <option value="">Link to a business</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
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
              <Input
                bare
                size="small"
                placeholder="e.g. Kongunadu Roadlines"
                value={doc.customerName}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, customerName: e.target.value })
                }}
                className="full-width"
              />
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold mb-1 proforma-invoice-studio-proforma-number-field-label">
                Billing Address — One line per row
              </label>
              <Textarea
                bare
                rows={3}
                placeholder="No 7, SIDCO Industrial Estate..."
                value={doc.billingAddress}
                onChange={(e) => {
                  setSavedFlag(false)
                  setDoc({ ...doc, billingAddress: e.target.value })
                }}
                className="full-width"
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
                <Input
                  bare
                  size="small"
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
                <Input
                  bare
                  size="small"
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
                <Button
                  variant="plain"
                  onClick={() => {
                    if (doc.items.length <= 1) return
                    setDoc({ ...doc, items: doc.items.filter((_, i) => i !== idx) })
                  }}
                  className="delete-button span-1 p-1-5"
                >
                  <Trash2 className="icon-sm" />
                </Button>
              </div>
            ))}
            <Button
              variant="plain"
              onClick={() => setDoc({ ...doc, items: [...doc.items, { description: '', amount: 0 }] })}
              className="inline-row text-small rounded-full border-secondary text-semibold proforma-invoice-studio-doc-button"
            >
              <Plus className="icon-sm" /> Add item
            </Button>

            <div className="text-small-stack-2-5 rounded-3-border p-3-5 proforma-invoice-studio-discount-panel">
              <div className="gap-2 grid-cols-3">
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Discount (₹)
                  </label>
                  <Input
                    bare
                    size="small"
                    type="number"
                    value={doc.discount}
                    onChange={(e) => setDoc({ ...doc, discount: e.target.value })}
                    className="full-width"
                  />
                </div>
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Tax Name
                  </label>
                  <Input
                    bare
                    size="small"
                    value={doc.taxName}
                    onChange={(e) => setDoc({ ...doc, taxName: e.target.value })}
                    className="full-width"
                  />
                </div>
                <div>
                  <label className="text-10px-muted block text-semibold mb-1 uppercase">
                    Tax %
                  </label>
                  <Input
                    bare
                    size="small"
                    type="number"
                    value={doc.taxPercent}
                    onChange={(e) => setDoc({ ...doc, taxPercent: e.target.value })}
                    className="full-width"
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
              <Input
                bare
                size="small"
                placeholder="e.g. 50% advance before work starts."
                value={doc.note}
                onChange={(e) => setDoc({ ...doc, note: e.target.value })}
                className="full-width"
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
                  <Button
                    variant="plain"
                    onClick={() => setOpenAcc(isOpen ? '' : key)}
                    className="row text-small gap-2-bold-strong full-width clickable proforma-invoice-studio-open-acc-button"
                  >
                    {isOpen ? <ChevronDown className="icon-sm" /> : <ChevronRight className="icon-sm" />}
                    {title}
                  </Button>
                  {isOpen && (
                    <div className="stack-xs text-small text-secondary pb-4 proforma-invoice-studio-stack">
                      {key === 'bank' && (
                        <div className="half-grid-tight">
                          <Input
                            bare
                            size="small"
                            placeholder="Bank Name"
                            value={effectiveCompany.bankName || ''}
                            onChange={(e) =>
                              setDoc({
                                ...doc,
                                companyOverride: { ...effectiveCompany, bankName: e.target.value },
                              })
                            }
                          />
                          <Input
                            bare
                            size="small"
                            placeholder="UPI ID"
                            value={effectiveCompany.upiId || ''}
                            onChange={(e) =>
                              setDoc({
                                ...doc,
                                companyOverride: { ...effectiveCompany, upiId: e.target.value },
                              })
                            }
                          />
                        </div>
                      )}
                      {key === 'logo' && <div>Uses company logo &amp; QR from Company Settings.</div>}
                      {key === 'contact' && (
                        <Input
                          bare
                          size="small"
                          placeholder="Sign-off"
                          value={effectiveCompany.signOff || ''}
                          onChange={(e) =>
                            setDoc({
                              ...doc,
                              companyOverride: { ...effectiveCompany, signOff: e.target.value },
                            })
                          }
                          className="full-width"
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
      <SendProformaModal
        onSendProforma={onSendProforma}
        dispatch={dispatch}
        doc={doc}
        sendOpen={sendOpen}
        setSendOpen={setSendOpen}
        sendEmailOn={sendEmailOn}
        setSendEmailOn={setSendEmailOn}
        sendToEmail={sendToEmail}
        setSendToEmail={setSendToEmail}
        sendCc={sendCc}
        setSendCc={setSendCc}
        sendSubject={sendSubject}
        setSendSubject={setSendSubject}
        sendWaOn={sendWaOn}
        setSendWaOn={setSendWaOn}
        sendWaPhone={sendWaPhone}
        setSendWaPhone={setSendWaPhone}
        subtotal={subtotal}
        taxable={taxable}
        total={total}
      />
    </div>
  )
}
