import { Badge, Modal } from '@/components/elements'
import { formatINR } from '@/utils/helpers/formatters'

export function RequestDetailsModal({ viewReq, setViewReq }) {
  return (
    <Modal
      open={Boolean(viewReq)}
      onClose={() => setViewReq(null)}
      title="Subscription Request Details"
      size="md"
    >
      {viewReq && (
        <div className="stack-md text-small">
          <div className="grid-1 rounded-3-border gap-3 p-4 bg-surface-muted-70 subscription-approvals-transaction-ref-panel">
            <div>
              <div className="text-tiny-faint medium">Business</div>
              <div className="mt-0-5 text-semibold text-strong-2">{viewReq.tenant?.name || '—'}</div>
            </div>
            <div>
              <div className="text-tiny-faint medium">Request Type</div>
              <div className="mt-0-5 text-semibold text-strong-2">{viewReq.req.requestType}</div>
            </div>
            <div>
              <div className="text-tiny-faint medium">Requested Plan</div>
              <div className="mt-0-5 text-semibold text-strong-2">
                {viewReq.req.requestedPlanName} ({viewReq.req.cycle})
              </div>
            </div>
            <div>
              <div className="text-tiny-faint medium">Amount</div>
              <div className="mt-0-5 text-semibold text-strong-2">{formatINR(viewReq.req.amount)}</div>
            </div>
            <div>
              <div className="text-tiny-faint medium">Invoice #</div>
              <div className="mt-0-5 text-semibold mono-strong">
                {viewReq.req.invoiceId || 'Not generated yet'}
              </div>
            </div>
            <div>
              <div className="text-tiny-faint medium">Status</div>
              <div className="mt-0-5">
                <Badge
                  tone={
                    viewReq.req.status === 'approved'
                      ? 'emerald'
                      : viewReq.req.status === 'rejected'
                      ? 'rose'
                      : viewReq.req.status === 'proof_submitted'
                      ? 'sky'
                      : 'amber'
                  }
                >
                  {viewReq.req.status}
                </Badge>
              </div>
            </div>
            {viewReq.req.transactionRef && (
              <div className="subscription-approvals-transaction-utr-ref-block">
                <div className="text-tiny-faint medium">Transaction / UTR Ref</div>
                <div className="mt-0-5 text-semibold mono-strong">{viewReq.req.transactionRef}</div>
              </div>
            )}
          </div>
          {viewReq.req.proofImageUrl && (
            <div className="field-stack rounded-3-border p-3">
              <span className="text-tiny-faint block medium">
                Payment Proof ({viewReq.req.proofName || 'receipt'})
              </span>
              <img
                src={viewReq.req.proofImageUrl}
                alt="Payment proof"
                className="rounded-2-border fit-contain subscription-approvals-image"
              />
            </div>
          )}
          {viewReq.req.rejectionReason && (
            <div className="bg-danger-50 text-danger-700 rounded-3 p-3-border-danger-200">
              <span className="text-semibold">Rejection Reason:</span> {viewReq.req.rejectionReason}
            </div>
          )}
          <div className="rounded-3-border p-3">
            <div className="text-tiny-faint medium">Notes</div>
            <p className="leading-1-625 mt-1-body">{viewReq.req.notes || '—'}</p>
          </div>
        </div>
      )}
    </Modal>
  )
}
