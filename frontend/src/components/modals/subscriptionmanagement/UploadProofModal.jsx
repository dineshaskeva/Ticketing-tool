import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Button, FilePicker, Form, Input, Modal } from '@/components/elements'
import { submitInvoicePaymentProof } from '@/redux/slices/platformSlice'
import { formatINR } from '@/utils/helpers/formatters'
import { FileText, Upload, X } from 'lucide-react'

function ProofForm({ invoice, onClose }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const [txRef, setTxRef] = useState('')
  const [proofName, setProofName] = useState('')
  const [proofImageUrl, setProofImageUrl] = useState('')
  const [proofFileSizeKb, setProofFileSizeKb] = useState(0)
  const [proofError, setProofError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setProofError('')
    const res = dispatch(submitInvoicePaymentProof({
      requestId: invoice.requestId,
      invoiceId: invoice.id,
      tenantId: currentUser.companyId,
      transactionRef: txRef,
      proofName,
      proofImageUrl,
      submittedBy: currentUser.name,
    }))
    if (!res.ok) {
      setProofError(res.error)
      return
    }
    onClose()
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      {proofError && (
        <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{proofError}</div>
      )}
      <div className="stack-tight text-small rounded-3-border p-3-5 bg-surface-muted">
        <div className="between flex">
          <span className="text-muted">Invoice #:</span>
          <strong className="mono-strong">{invoice.number}</strong>
        </div>
        <div className="between flex">
          <span className="text-muted">Plan:</span>
          <strong className="text-strong">
            {invoice.plan} ({invoice.cycle})
          </strong>
        </div>
        <div className="between flex">
          <span className="text-muted">Amount to Pay:</span>
          <strong className="text-28a735">{formatINR(invoice.amount)}</strong>
        </div>
      </div>

      <Input
        label="Transaction / UTR Reference *"
        value={txRef}
        onChange={(e) => setTxRef(e.target.value)}
        placeholder="e.g., UTR-ABC-9823410"
        required
      />

      <div>
        <label className="text-small block text-semibold mb-1-5-body">
          Payment Proof File (PNG, JPG, WEBP, or PDF · Max 5 MB)
        </label>
        {proofImageUrl ? (
          <div className="row rounded-3-border between gap-3 p-3-bg-surface-muted">
            <div className="row-lg-shrink">
              {proofName.toLowerCase().endsWith('.pdf') ? (
                <div className="row rounded-2-border keep-size bg-surface justify-center subscription-icon-box">
                  <FileText className="icon-lg text-danger-600" />
                </div>
              ) : (
                <img
                  src={proofImageUrl}
                  alt="Payment proof"
                  className="rounded-2-border keep-size fit-cover subscription-image"
                />
              )}
              <div className="can-shrink">
                <div className="text-small ellipsis text-semibold text-strong-2">{proofName}</div>
                <div className="text-11px text-success-700">
                  Validated &amp; ready ({proofFileSizeKb} KB)
                </div>
              </div>
            </div>
            <Button
              variant="plain"
              onClick={() => {
                setProofName('')
                setProofImageUrl('')
                setProofFileSizeKb(0)
              }}
              aria-label="Remove payment proof"
              className="p-1-5-rounded-2 delete-button hover-bg-danger-50"
            >
              <X className="icon-md" />
            </Button>
          </div>
        ) : (
          <FilePicker
            size="sm"
            className="full-width"
            leftIcon={<Upload className="icon-md" />}
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setProofError('')
              const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
              if (!allowed.includes(file.type)) {
                setProofError('Invalid file format. Please upload PNG, JPG, WEBP, or PDF.')
                return
              }
              if (file.size > 5 * 1024 * 1024) {
                setProofError('File exceeds 5 MB maximum upload size.')
                return
              }
              setProofName(file.name)
              setProofFileSizeKb(Math.max(1, Math.round(file.size / 1024)))
              const reader = new FileReader()
              reader.onload = () => setProofImageUrl(String(reader.result || ''))
              reader.readAsDataURL(file)
            }}
          >
            Upload Payment Proof (PNG, JPG, WEBP, PDF · Max 5 MB)
          </FilePicker>
        )}
      </div>

      <div className="justify-end flex-gap-2 pt-2-border-top-light">
        <Button variant="secondary" type="button" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" type="submit">
          Submit Payment
        </Button>
      </div>
    </Form>
  )
}

/** Pays one invoice from useCompanyBilling by sending its transaction reference and proof. */
export function UploadProofModal({ invoice, onClose }) {
  return (
    <Modal
      open={Boolean(invoice)}
      onClose={onClose}
      title="Pay Invoice"
      description="Enter your payment reference and upload the receipt. ASKEVA checks it and activates your plan."
    >
      {invoice && <ProofForm key={invoice.id} invoice={invoice} onClose={onClose} />}
    </Modal>
  )
}
