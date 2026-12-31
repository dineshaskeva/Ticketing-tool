import { Button, Modal } from '@/components/elements'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

export function ViewInvoiceModal({
  tenant,
  viewInvoiceTarget,
  setViewInvoiceTarget,
  setProofTarget,
  setTxRef,
  setProofName,
  setProofImageUrl,
  setProofError,
}) {
  return (
    <Modal
      open={Boolean(viewInvoiceTarget)}
      onClose={() => setViewInvoiceTarget(null)}
      title={`Proforma Invoice — ${viewInvoiceTarget?.id || ''}`}
      description="Review the invoice sent by ASKEVA Super Admin."
    >
      {viewInvoiceTarget?.invoiceObj && (
        <div className="stack-md text-small">
          <div className="stack-xs rounded-3-border p-4-bg-surface-muted">
            <div className="between flex">
              <span className="text-muted">Organization:</span>
              <strong className="text-strong">{tenant.name}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Item / Plan:</span>
              <strong className="text-strong">
                {viewInvoiceTarget.plan} ({viewInvoiceTarget.cycle})
              </strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Issued Date:</span>
              <strong className="text-strong">{viewInvoiceTarget.date}</strong>
            </div>
            <div className="between flex">
              <span className="text-muted">Due Date:</span>
              <strong className="text-strong">
                {formatDate(viewInvoiceTarget.invoiceObj.dueDate)}
              </strong>
            </div>
            {viewInvoiceTarget.invoiceObj.subtotal !== undefined && (
              <>
                <div className="between pt-2-border-top flex">
                  <span className="text-muted">Subtotal:</span>
                  <span>{formatINR(viewInvoiceTarget.invoiceObj.subtotal)}</span>
                </div>
                <div className="between flex">
                  <span className="text-muted">
                    GST ({viewInvoiceTarget.invoiceObj.taxRate ?? 18}%):
                  </span>
                  <span>{formatINR(viewInvoiceTarget.invoiceObj.taxAmount || 0)}</span>
                </div>
              </>
            )}
            <div className="text-body between pt-2-border-top flex">
              <strong className="text-strong">Total Amount:</strong>
              <strong className="text-28a735">{formatINR(viewInvoiceTarget.amount)}</strong>
            </div>
            {viewInvoiceTarget.invoiceObj.notes && (
              <div className="text-secondary pt-2-border-top">
                <span className="text-faint block subscription-notes-label">Notes:</span>
                {viewInvoiceTarget.invoiceObj.notes}
              </div>
            )}
          </div>
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setViewInvoiceTarget(null)}>
              Close
            </Button>
            {viewInvoiceTarget.canPay && (
              <Button
                type="button"
                onClick={() => {
                  const row = viewInvoiceTarget
                  setViewInvoiceTarget(null)
                  setProofError('')
                  setTxRef('')
                  setProofName('')
                  setProofImageUrl('')
                  setProofTarget({
                    requestId: row.requestId,
                    invoiceId: row.rawInvoiceId || row.id,
                    planName: row.plan,
                    cycle: row.cycle,
                    amount: row.amount,
                  })
                }}
              >
                Approve &amp; Pay
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
