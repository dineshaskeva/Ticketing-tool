import { Alert } from 'antd'
import { Building2, CalendarCheck, CircleCheck, Plug } from 'lucide-react'
import { Badge, Button, DetailTile, IntegrationIcon, Modal, Stepper } from '@/components/elements'
import { formatDate } from '@/utils/helpers/formatters'

/** One integration request from useIntegrationRequests. `actions` are extra footer buttons. */
export function IntegrationRequestDetailsModal({ request, showBusiness = false, actions, onClose }) {
  const isRejected = request?.state === 'rejected'
  const steps = request && [
    { label: 'Requested', sublabel: formatDate(request.date) },
    { label: isRejected ? 'Rejected' : request.state === 'approved' ? 'Approved' : 'Approval', sublabel: request.reviewedAt ? formatDate(request.reviewedAt) : undefined },
    { label: 'Ready to Connect' },
  ]
  const step = request?.state === 'approved' ? (request.exists ? 3 : 2) : 1

  return (
    <Modal
      open={Boolean(request)}
      onClose={onClose}
      title="Integration Request Details"
      size="lg"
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
              <div className="row gap-3 can-shrink">
                <IntegrationIcon id={request.integrationId} />
                <div className="can-shrink">
                  <h3 className="card-title-soft">{request.integration}</h3>
                  <p className="text-small text-muted">{request.stage}</p>
                </div>
              </div>
              <Badge tone={request.tone} dot>{request.status}</Badge>
            </div>
            <div className="detail-panel-body">
              <Stepper steps={steps} currentStep={step} status={isRejected ? 'error' : undefined} />
            </div>
          </section>

          {isRejected && request.remarks && <Alert type="error" showIcon title="Reason for rejection" description={request.remarks} />}

          <dl className="detail-tiles">
            {showBusiness && (
              <DetailTile icon={Building2} tone="indigo" label="Business">
                {request.business}
                {request.owner && <div className="text-small text-muted">{request.owner}</div>}
              </DetailTile>
            )}
            <DetailTile icon={Plug} tone="purple" label="Request Type">{request.isCustom ? 'New integration' : 'Not in plan'}</DetailTile>
            <DetailTile icon={CalendarCheck} tone="sky" label="Requested On">{formatDate(request.date)}</DetailTile>
            <DetailTile icon={CircleCheck} tone="green" label="Reviewed On">
              {request.reviewedAt ? formatDate(request.reviewedAt) : <span className="detail-empty">{request.state === 'pending' ? 'Not reviewed yet' : 'Not recorded'}</span>}
            </DetailTile>
          </dl>

          {request.notes && (
            <div className="rounded-3-border p-3 text-small">
              <div className="text-muted">Why it is needed</div>
              <p className="text-strong mt-0-5">{request.notes}</p>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
