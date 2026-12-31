import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Mail, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import { Button, FilePicker, Input, Modal } from '@/components/elements'
import { DEFAULT_COMPANY_SETTINGS, ProformaPreviewSheet } from '@/components/tabs/ProformaInvoiceStudio'
import { addToast } from '@/redux/slices/toastsSlice'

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
              <Input
                bare
                size="small"
                value={draft.companyName}
                onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                className="full-width"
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
                  <FilePicker
                    size="sm"
                    leftIcon={<Upload className="icon-sm" />}
                    accept="image/*"
                    onChange={handleImageUpload('logoUrl')}
                  >
                    Upload
                  </FilePicker>
                  {draft.logoUrl && (
                    <Button
                      variant="plain"
                      onClick={() => setDraft({ ...draft, logoUrl: '' })}
                      className="p-1-5-rounded-2 text-muted hover-danger-600 clickable border"
                    >
                      <Trash2 className="icon-sm" />
                    </Button>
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
                  <FilePicker
                    size="sm"
                    leftIcon={<Upload className="icon-sm" />}
                    accept="image/*"
                    onChange={handleImageUpload('qrUrl')}
                  >
                    Upload
                  </FilePicker>
                  {draft.qrUrl && (
                    <Button
                      variant="plain"
                      onClick={() => setDraft({ ...draft, qrUrl: '' })}
                      className="p-1-5-rounded-2 text-muted hover-danger-600 clickable border"
                    >
                      <Trash2 className="icon-sm" />
                    </Button>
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
                  <Input
                    bare
                    size="small"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="full-width"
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
              <Input
                bare
                size="small"
                value={draft.address || ''}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="full-width"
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
                  <Input
                    bare
                    size="small"
                    value={draft[key] || ''}
                    onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                    className="full-width"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="text-11px text-muted block text-semibold caps proforma-invoice-studio-company-name-field-label">
                Footer Note (Optional)
              </label>
              <Input
                bare
                size="small"
                placeholder="e.g. This is a proforma invoice, not a tax invoice."
                value={draft.footerNote || ''}
                onChange={(e) => setDraft({ ...draft, footerNote: e.target.value })}
                className="full-width"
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
