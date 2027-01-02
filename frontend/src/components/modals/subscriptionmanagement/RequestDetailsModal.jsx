import { Alert } from 'antd'
import { ArrowRight, Building2, CalendarCheck, ReceiptText, RefreshCw, Tag, Wallet } from 'lucide-react'
import { Badge, Button, DetailTile, Modal, PlanBadge, Stepper } from '@/components/elements'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

/** One plan request from useCompanyBilling. `showBusiness` adds who asked, `actions` are extra footer buttons. */
export function RequestDetailsModal({ request, showBusiness = false, actions, onClose }) {
  const isRejected = request?.state === 'rejected'
  const steps = request
    ? [
        { label: 'Requested', date: request.date },
        { label: isRejected ? 'Rejected' : request.step > 1 ? 'Approved' : 'Approval', date: request.approvedAt },
        { label: 'Invoice Sent', date: request.invoiceSentAt },
        { label: 'Paid & Active', date: request.activatedAt },
      ].map(({ label, date }) => ({ label, sublabel: date ? formatDate(date) : undefined }))
    : []

  return (
    <Modal
      open={Boolean(request)}
      onClose={onClose}
      title="Plan Request Details"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          {actions}
        </>
      }
    >
      {request && (
        <div className="stack-md">
          <section className="detail-panel">
            <div className="detail-header">
              <div className="can-shrink">
                <div className="row wrap gap-2">
                  {request.currentPlan && (
                    <>
                      <PlanBadge name={request.currentPlan} />
                      <ArrowRight className="icon-sm text-muted" role="img" aria-label="to" />
                    </>
                  )}
                  <PlanBadge name={request.plan} size="lg" />
                </div>
                <p className="text-small text-muted mt-2">{request.stage}</p>
              </div>
              <Badge tone={request.tone} dot>{request.status}</Badge>
            </div>
            <div className="detail-panel-body">
              <Stepper steps={steps} currentStep={request.step} status={isRejected ? 'error' : undefined} />
            </div>
          </section>

          {request.reason && <Alert type="error" showIcon title="Reason for rejection" description={request.reason} />}
          {request.remarks && <Alert type="info" showIcon title="Remarks from ASKEVA" description={request.remarks} />}

          <dl className="detail-tiles">
            {showBusiness && (
              <DetailTile icon={Building2} tone="indigo" label="Business">
                {request.business}
                {request.owner && <div className="text-small text-muted">{request.owner}</div>}
              </DetailTile>
            )}
            <DetailTile icon={Tag} tone="rose" label="Request Type">{request.type}</DetailTile>
            <DetailTile icon={Wallet} tone="green" label={request.invoice ? 'Amount (with GST)' : 'Plan Price (before GST)'}>
              {formatINR(request.invoice?.amount ?? request.amount)}
            </DetailTile>
            <DetailTile icon={RefreshCw} tone="purple" label="Billing Cycle">{request.cycle}</DetailTile>
            <DetailTile icon={CalendarCheck} tone="sky" label="Requested On">{formatDate(request.date)}</DetailTile>
            <DetailTile icon={ReceiptText} tone="amber" label="Invoice Number">
              {request.invoice?.number || <span className="detail-empty">Not issued yet</span>}
            </DetailTile>
          </dl>

          {request.notes && (
            <div className="rounded-3-border p-3 text-small">
              <div className="text-muted">Notes from the business owner</div>
              <p className="text-strong mt-0-5">{request.notes}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
