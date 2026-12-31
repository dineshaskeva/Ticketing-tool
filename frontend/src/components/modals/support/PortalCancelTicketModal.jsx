import { Button, Form, Input, Modal, Textarea } from '@/components/elements'
import { normalizeRole } from '@/utils/domain/permissions'
import { requestOrCancelTicket } from '@/redux/slices/ticketsSlice'

export function PortalCancelTicketModal({
  dispatch,
  currentUser,
  cancellationPolicies,
  companyCustomers,
  cancelTicketTarget,
  setCancelTicketTarget,
  cancelReason,
  setCancelReason,
  cancelRemarks,
  setCancelRemarks,
}) {
  return (
    <Modal
      open={Boolean(cancelTicketTarget)}
      onClose={() => setCancelTicketTarget(null)}
      title={`Cancel Ticket ${cancelTicketTarget?.id || ''}`}
      description={
        cancellationPolicies.requireApproval && !cancellationPolicies.autoCancelWhenPermitted
          ? 'Your cancellation request will be reviewed by the support team.'
          : 'This will cancel the ticket and preserve it in your ticket timeline.'
      }
      size="sm"
    >
      {cancelTicketTarget && (
        <Form
          onSubmit={(e) => {
            e.preventDefault()
            const actor =
              currentUser && normalizeRole(currentUser.role, currentUser.tier) === 'CUSTOMER'
                ? currentUser
                : companyCustomers[0]
            const res = dispatch(requestOrCancelTicket(
              cancelTicketTarget.id,
              { reason: cancelReason, remarks: cancelRemarks },
              actor,
              cancellationPolicies
            ))
            if (res?.ok) {
              setCancelTicketTarget(null)
            }
          }}
          className="stack-form"
        >
          <div>
            <label className="text-small block text-semibold text-body-2 mb-1">
              Cancellation Reason {cancellationPolicies.reasonMandatory !== false && '*'}
            </label>
            <Textarea
              bare
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Explain why you want to cancel this ticket..."
              required={cancellationPolicies.reasonMandatory !== false}
              className="full-width"
            />
          </div>
          {cancellationPolicies.allowCustomerRemarks !== false && (
            <div>
              <label className="text-small block text-semibold text-body-2 mb-1">
                Additional Remarks (Optional)
              </label>
              <Input
                bare
                size="small"
                value={cancelRemarks}
                onChange={(e) => setCancelRemarks(e.target.value)}
                placeholder="Optional remarks..."
                className="full-width"
              />
            </div>
          )}
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setCancelTicketTarget(null)}>
              Close
            </Button>
            <Button variant="danger" type="submit">
              Confirm Cancellation
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
