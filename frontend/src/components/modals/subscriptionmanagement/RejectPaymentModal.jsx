import { Button, Form, Modal, Textarea } from '@/components/elements'

export function RejectPaymentModal({
  rejectTarget,
  setRejectTarget,
  rejectReason,
  setRejectReason,
  rejectError,
  handleReject,
}) {
  return (
    <Modal
      open={Boolean(rejectTarget)}
      onClose={() => setRejectTarget(null)}
      title="Reject Payment Proof"
    >
      <Form onSubmit={handleReject} className="stack-md">
        {rejectError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>
        )}
        <Textarea
          label="Mandatory Rejection Reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="e.g., UTR reference mismatch or unreadable receipt..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" type="submit">
            Reject Payment
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
