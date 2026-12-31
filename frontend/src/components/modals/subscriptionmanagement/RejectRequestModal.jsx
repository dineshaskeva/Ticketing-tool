import { Button, Form, Modal, Textarea } from '@/components/elements'

export function RejectRequestModal({
  rejectTarget,
  setRejectTarget,
  rejectReason,
  setRejectReason,
  rejectError,
  handleRejectSubmit,
}) {
  return (
    <Modal
      open={Boolean(rejectTarget)}
      onClose={() => setRejectTarget(null)}
      title="Reject Subscription Request"
    >
      <Form onSubmit={handleRejectSubmit} className="stack-md">
        {rejectError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>
        )}
        <Textarea
          label="Mandatory Rejection Reason"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Explain why this subscription request is rejected..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>
            Cancel
          </Button>
          <Button variant="danger" type="submit">
            Reject Request
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
