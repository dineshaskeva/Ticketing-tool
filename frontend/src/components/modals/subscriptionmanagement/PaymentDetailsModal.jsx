import { Modal } from '@/components/elements'
import { formatINR } from '@/utils/helpers/formatters'
import { FileImage } from 'lucide-react'

export function PaymentDetailsModal({ viewPayment, setViewPayment }) {
  return (
    <Modal
      open={Boolean(viewPayment)}
      onClose={() => setViewPayment(null)}
      title="Payment Proof & Details"
    >
      {viewPayment && (
        <div className="stack-sm text-small">
          <div><span className="text-faint">Business:</span> <strong>{viewPayment.businessName}</strong></div>
          <div><span className="text-faint">Owner:</span> <strong>{viewPayment.ownerName}</strong></div>
          <div><span className="text-faint">Plan:</span> <strong>{viewPayment.planName} ({viewPayment.cycle})</strong></div>
          <div><span className="text-faint">Amount:</span> <strong>{formatINR(viewPayment.amount)}</strong></div>
          <div><span className="text-faint">Transaction Ref:</span> <strong className="code-text">{viewPayment.transactionRef}</strong></div>
          <div className="row rounded-3-border p-3-bg-surface-muted gap-2">
            <FileImage className="icon-md text-primary" />
            <span className="medium text-title">{viewPayment.proofName || 'Uploaded payment receipt'}</span>
          </div>
          {viewPayment.rejectionReason && (
            <div className="p-2-5 bg-danger-50 text-danger-700 rounded-2">
              Rejection Reason: {viewPayment.rejectionReason}
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
