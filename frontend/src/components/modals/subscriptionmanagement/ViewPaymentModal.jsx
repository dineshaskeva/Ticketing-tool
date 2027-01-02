import { Alert, Typography } from 'antd'
import { Badge, Button, Modal } from '@/components/elements'
import { formatDateTime, formatINR } from '@/utils/helpers/formatters'

/** The uploaded receipt of a payment, as a picture when it is one. */
export function PaymentProof({ payment }) {
  if (!payment?.proofUrl) {
    return payment?.proofName ? <p className="text-small text-muted">Proof: {payment.proofName} (file not available)</p> : null
  }
  return (
    <div className="stack-sm rounded-3-border p-3 text-center">
      {payment.proofUrl.startsWith('data:image/') && (
        <img
          src={payment.proofUrl}
          alt="Uploaded payment proof"
          className="rounded-2 push-right-mr-auto fit-contain subscription-approvals-image-2"
        />
      )}
      <Typography.Link href={payment.proofUrl} download={payment.proofName}>
        Download {payment.proofName}
      </Typography.Link>
    </div>
  )
}

/** One payment from useCompanyBilling, with the proof that was uploaded for it. `actions` are extra footer buttons. */
export function ViewPaymentModal({ payment, showBusiness = false, actions, onClose }) {
  const rows = payment
    ? [
        ['Status', <Badge key="status" tone={payment.tone} dot>{payment.status}</Badge>],
        showBusiness && ['Business', payment.business],
        ['Transaction / UTR Ref', payment.reference || 'Recorded by ASKEVA'],
        payment.method && ['Payment Method', payment.method],
        ['Invoice Number', payment.invoiceNumber || 'Not linked'],
        ['Plan', `${payment.plan} (${payment.cycle})`],
        ['Amount', formatINR(payment.amount)],
        ['Date', formatDateTime(payment.date)],
      ].filter(Boolean)
    : []

  return (
    <Modal
      open={Boolean(payment)}
      onClose={onClose}
      title="Payment Details"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {actions}
        </>
      }
    >
      {payment && (
        <div className="stack-md text-small">
          {payment.reason && <Alert type="error" showIcon title="Payment rejected" description={payment.reason} />}
          <div className="stack-sm rounded-3-border p-4-bg-surface-muted">
            {rows.map(([label, value]) => (
              <div key={label} className="between flex gap-3">
                <span className="text-muted">{label}</span>
                <strong className="text-strong">{value}</strong>
              </div>
            ))}
          </div>
          <PaymentProof payment={payment} />
        </div>
      )}
    </Modal>
  )
}
