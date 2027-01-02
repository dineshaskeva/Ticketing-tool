import { useMemo, useRef, useState } from 'react'
import dayjs from 'dayjs'
import { Landmark, Plus, Printer, ReceiptText, Save, Send, Trash2, UserRound, WalletCards } from 'lucide-react'
import {
  Accordion,
  BackButton,
  Badge,
  Button,
  DetailPanel,
  Input,
  NumberInput,
  Select,
  Textarea,
} from '@/components/elements'
import { useDispatch } from 'react-redux'
import { InvoiceSheet } from '@/components/tabs/InvoiceSheet'
import { addToast } from '@/redux/slices/toastsSlice'
import { safeRead, safeWrite, STORAGE_KEYS } from '@/store/storageService'
import { SendProformaModal } from '@/components/modals/finance/SendProformaModal'
import { getInvoiceTotals } from '@/utils/entities/invoiceUtils'
import { formatINR } from '@/utils/helpers/formatters'
import { printElement } from '@/utils/helpers/print'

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

const BANK_FIELDS = [
  ['accountName', 'Account Name'],
  ['accountNumber', 'Account Number'],
  ['bankName', 'Bank Name'],
  ['ifscCode', 'IFSC Code'],
  ['branch', 'Branch'],
  ['upiId', 'UPI ID'],
]
const CONTACT_FIELDS = [
  ['phone', 'Phone'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['gstin', 'GSTIN'],
  ['signOff', 'Sign-off'],
  ['footerNote', 'Footer Note'],
]

const getErrors = (doc, total) => ({
  customerName: doc.customerName.trim() ? '' : 'Enter the customer name.',
  proformaNumber: doc.proformaNumber.trim() ? '' : 'Enter the proforma number.',
  items:
    total <= 0
      ? 'Add at least one item with an amount.'
      : doc.items.some((item) => !item.description.trim())
      ? 'Describe every item.'
      : '',
})

/** Creates or edits an invoice: the form on the left, the finished page on the right. */
export function ProformaBuilderPage({
  companySettings,
  tenants = [],
  initialProforma = null,
  nextNumber = '',
  onBack,
  onSaved,
  onSendProforma,
}) {
  const dispatch = useDispatch()
  const sheetRef = useRef(null)
  const [doc, setDoc] = useState(() => ({
    id: `pi-${Date.now()}`,
    proformaNumber: nextNumber,
    date: dayjs().format('YYYY-MM-DD'),
    dueDate: dayjs().add(7, 'day').format('YYYY-MM-DD'),
    heading: '',
    projectTenantId: '',
    customerName: '',
    attention: '',
    billingAddress: '',
    items: [{ description: '', amount: 0 }],
    discount: 0,
    taxName: 'GST',
    taxPercent: 18,
    note: '',
    status: 'Saved',
    ...initialProforma,
  }))
  const [isSaved, setIsSaved] = useState(Boolean(initialProforma) && initialProforma.status !== 'Draft')
  const [showErrors, setShowErrors] = useState(false)
  const [sendOpen, setSendOpen] = useState(false)
  const [sendEmailOn, setSendEmailOn] = useState(true)
  const [sendToEmail, setSendToEmail] = useState('')
  const [sendCc, setSendCc] = useState('')
  const [sendSubject, setSendSubject] = useState('')
  const [sendWaOn, setSendWaOn] = useState(false)
  const [sendWaPhone, setSendWaPhone] = useState('')

  const totals = useMemo(() => getInvoiceTotals(doc), [doc])
  const errors = getErrors(doc, totals.total)
  const errorOf = (field) => (showErrors ? errors[field] : '')
  // The pictures always come from Company Settings
  const company = {
    ...companySettings,
    ...doc.companyOverride,
    logoUrl: companySettings.logoUrl,
    qrUrl: companySettings.qrUrl,
  }

  const update = (changes) => {
    setIsSaved(false)
    setDoc((prev) => ({ ...prev, ...changes }))
  }
  const field = (name) => ({ value: doc[name] || '', onChange: (e) => update({ [name]: e.target.value }) })
  const updateItem = (index, changes) =>
    update({ items: doc.items.map((item, i) => (i === index ? { ...item, ...changes } : item)) })
  const updateCompany = (changes) => update({ companyOverride: { ...doc.companyOverride, ...changes } })

  const pickBusiness = (tenantId) => {
    const tenant = tenants.find((t) => t.id === tenantId)
    update(
      tenant
        ? {
            projectTenantId: tenantId,
            customerName: tenant.name,
            attention: tenant.ownerName || '',
            billingAddress: tenant.location || '',
            customerEmail: tenant.ownerEmail || '',
          }
        : { projectTenantId: '' }
    )
  }

  const handleSave = () => {
    const existing = loadSavedProformas()
    const payload = { ...doc, status: 'Saved', total: totals.total, updatedAt: new Date().toISOString() }
    const next = existing.some((x) => x.id === payload.id)
      ? existing.map((x) => (x.id === payload.id ? payload : x))
      : [payload, ...existing]
    saveProformasList(next)
    setIsSaved(true)
    onSaved?.(next)
    dispatch(addToast({ title: 'Proforma saved', message: `${doc.proformaNumber} saved.`, type: 'success' }))
  }

  const handleSend = () => {
    if (Object.values(errors).some(Boolean)) {
      setShowErrors(true)
      dispatch(addToast({ title: 'Invoice not complete', message: 'Fill in the fields marked in red.', type: 'error' }))
      return
    }
    setSendToEmail(doc.customerEmail || '')
    setSendWaPhone(tenants.find((t) => t.id === doc.projectTenantId)?.phone || '')
    setSendSubject(`Proforma invoice ${doc.proformaNumber} – ${company.companyName}`)
    setSendOpen(true)
  }
  const print = () => printElement(sheetRef.current)

  const companyFields = (fields) => (
    <div className="grid-1 gap-4 form-grid">
      {fields.map(([key, label]) => (
        <Input key={key} label={label} value={company[key] || ''} onChange={(e) => updateCompany({ [key]: e.target.value })} />
      ))}
    </div>
  )

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <div className="row wrap gap-2">
            <h1 className="page-title">{onSendProforma ? 'Generate Invoice' : 'Proforma Invoice'}</h1>
            <Badge tone={isSaved ? 'emerald' : 'amber'} dot>{isSaved ? 'Saved' : 'Not saved'}</Badge>
          </div>
          <p className="text-body text-muted mt-0-5">{doc.proformaNumber} · The preview updates as you type</p>
        </div>
        <div className="row wrap-gap-2">
          <Button variant="secondary" size="sm" leftIcon={<Save className="icon-sm" />} onClick={handleSave}>Save</Button>
          <Button variant="secondary" size="sm" leftIcon={<Printer className="icon-sm" />} onClick={print}>Print / Save PDF</Button>
          <Button size="sm" leftIcon={<Send className="icon-sm" />} onClick={handleSend}>Send</Button>
          <BackButton onClick={onBack} />
        </div>
      </div>

      <div className="invoice-builder">
        <div className="stack-lg can-shrink">
          <DetailPanel icon={UserRound} title="Bill To">
            <div className="stack-md">
              <div className="grid-1 gap-4 form-grid">
                <Select
                  label="Business"
                  value={doc.projectTenantId}
                  onChange={(e) => pickBusiness(e.target.value)}
                  options={[{ value: '', label: 'Not linked to a business' }, ...tenants.map((t) => ({ value: t.id, label: t.name }))]}
                  disabled={Boolean(onSendProforma)}
                />
                <Input label="Customer Name" required placeholder="e.g. Giant Merchant" error={errorOf('customerName')} {...field('customerName')} />
                <Input label="Contact Person" placeholder="Printed as Attn:" {...field('attention')} />
                <Input label="Customer Email" type="email" placeholder="name@company.in" {...field('customerEmail')} />
              </div>
              <Textarea label="Billing Address" rows={3} placeholder="One line per row" {...field('billingAddress')} />
            </div>
          </DetailPanel>

          <DetailPanel icon={ReceiptText} title="Invoice Details">
            <div className="grid-1 gap-4 form-grid">
              <Input label="Proforma Number" required error={errorOf('proformaNumber')} {...field('proformaNumber')} />
              <Input label="Heading" placeholder="e.g. Plan Upgrade" {...field('heading')} />
              <Input label="Invoice Date" type="date" {...field('date')} />
              <Input label="Due Date" type="date" min={doc.date} {...field('dueDate')} />
            </div>
          </DetailPanel>

          <DetailPanel icon={WalletCards} title="Items & Total">
            <div className="stack-md">
              <div className="stack-sm">
                <div className="invoice-item text-small text-semibold text-muted" aria-hidden="true">
                  <span>#</span>
                  <span>Description</span>
                  <span>Amount (₹)</span>
                </div>
                {doc.items.map((item, index) => (
                  <div key={index} className="invoice-item">
                    <span className="text-small text-semibold text-muted">{index + 1}</span>
                    <Input
                      bare
                      aria-label={`Item ${index + 1} description`}
                      placeholder="What is being billed"
                      value={item.description}
                      onChange={(e) => updateItem(index, { description: e.target.value })}
                    />
                    <NumberInput
                      aria-label={`Item ${index + 1} amount`}
                      value={item.amount}
                      onChange={(amount) => updateItem(index, { amount: amount ?? 0 })}
                    />
                    <Button
                      variant="plain"
                      className="delete-button p-1-5"
                      aria-label={`Remove item ${index + 1}`}
                      disabled={doc.items.length === 1}
                      onClick={() => update({ items: doc.items.filter((_, i) => i !== index) })}
                    >
                      <Trash2 className="icon-md" />
                    </Button>
                  </div>
                ))}
                {errorOf('items') && <p className="text-small text-danger-600">{errors.items}</p>}
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus className="icon-sm" />}
                    onClick={() => update({ items: [...doc.items, { description: '', amount: 0 }] })}
                  >
                    Add Item
                  </Button>
                </div>
              </div>

              <div className="invoice-tax-fields">
                <NumberInput label="Discount (₹)" value={doc.discount} onChange={(discount) => update({ discount: discount ?? 0 })} />
                <Input label="Tax Name" {...field('taxName')} />
                <NumberInput label="Tax %" max={100} precision={2} value={doc.taxPercent} onChange={(taxPercent) => update({ taxPercent: taxPercent ?? 0 })} />
              </div>

              <dl className="invoice-totals">
                <div><dt>Subtotal</dt><dd>{formatINR(totals.subtotal)}</dd></div>
                {totals.discount > 0 && <div><dt>Discount</dt><dd>- {formatINR(totals.discount)}</dd></div>}
                <div><dt>{doc.taxName || 'Tax'} ({totals.taxPercent}%)</dt><dd>{formatINR(totals.taxAmount)}</dd></div>
                <div className="invoice-totals-final"><dt>Total</dt><dd>{formatINR(totals.total)}</dd></div>
              </dl>

              <Textarea label="Note (Optional)" rows={2} placeholder="e.g. 50% advance before work starts" {...field('note')} />
            </div>
          </DetailPanel>

          <DetailPanel icon={Landmark} title="Bank & Contact">
            <p className="text-small text-muted mb-2">
              Filled from Company Settings. Changes here are for this invoice only.
            </p>
            <Accordion
              defaultOpen={false}
              items={[
                { key: 'bank', title: 'Bank details', content: companyFields(BANK_FIELDS) },
                {
                  key: 'contact',
                  title: 'Contact & footer',
                  content: (
                    <div className="stack-md">
                      <Input label="Address" value={company.address || ''} onChange={(e) => updateCompany({ address: e.target.value })} />
                      {companyFields(CONTACT_FIELDS)}
                    </div>
                  ),
                },
              ]}
            />
          </DetailPanel>
        </div>

        <div className="invoice-preview">
          <InvoiceSheet ref={sheetRef} doc={doc} company={company} />
        </div>
      </div>

      <SendProformaModal
        onSendProforma={onSendProforma}
        onPrint={print}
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
        subtotal={totals.subtotal}
        taxable={totals.taxable}
        total={totals.total}
      />
    </div>
  )
}
