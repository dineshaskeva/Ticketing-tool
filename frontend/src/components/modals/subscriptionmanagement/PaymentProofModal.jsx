import { Button, Modal } from '@/components/elements'
import { formatINR } from '@/utils/helpers/formatters'
import { approveSubscriptionRequest } from '@/redux/slices/platformSlice'

export function PaymentProofModal({ dispatch, proofReq, setProofReq }) {
  return (
    <Modal
      open={Boolean(proofReq)}
      onClose={() => setProofReq(null)}
      title="Payment Proof Verification"
      description="Inspect the uploaded payment proof and activate the subscription or integration."
    >
      {proofReq && (
        <div className="stack-md text-small">
          <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
            <div className="between flex">
              <span className="text-muted">Business:</span>
              <strong className="text-strong">{proofReq.tenant?.name}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Requested:</span>
              <strong className="text-strong">
                {proofReq.req.requestedPlanName} ({proofReq.req.cycle})
              </strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Invoice #:</span>
              <strong className="mono-strong">{proofReq.req.invoiceId || '—'}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Transaction / UTR Ref:</span>
              <strong className="mono-strong">{proofReq.req.transactionRef || '—'}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Amount:</span>
              <strong className="text-28a735">{formatINR(proofReq.req.amount)}</strong>
            </div>
          </div>
          {proofReq.req.proofImageUrl ? (
            <div className="rounded-3-border p-3-bg-surface text-center">
              <img
                src={proofReq.req.proofImageUrl}
                alt="Uploaded payment proof"
                className="rounded-2 push-right-mr-auto fit-contain subscription-approvals-image-2"
              />
              <div className="text-11px text-muted mt-1-5">{proofReq.req.proofName}</div>
            </div>
          ) : (
            <div className="text-center-muted border-border p-6 rounded-3 outlined subscription-approvals-image-attached-panel">
              No image attached ({proofReq.req.proofName || 'reference only'})
            </div>
          )}
          <div className="justify-end flex-gap-2 pt-2-border-top-light">
            <Button variant="secondary" type="button" onClick={() => setProofReq(null)}>
              Close
            </Button>
            {['proof_submitted', 'invoice_sent'].includes(proofReq.req.status) && (
              <Button
                type="button"
                onClick={() => {
                  dispatch(approveSubscriptionRequest(proofReq.req.id))
                  setProofReq(null)
                }}
              >
                {proofReq.req.requestType === 'Integration Add-on'
                  ? 'Approve & Activate Integration'
                  : 'Approve & Activate Plan'}
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
