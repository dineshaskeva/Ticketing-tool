import { Button, Form, Modal, Textarea } from '@/components/elements'

export function RejectInternalEscalationModal({
  rejectTarget,
  setRejectTarget,
  rejectRemarks,
  setRejectRemarks,
  rejectError,
  handleReject,
}) {
  return (
    <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject L2 Escalation">
      <Form onSubmit={handleReject} className="stack-md">
        {rejectError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{rejectError}</div>}
        <Textarea
          label="Mandatory Rejection Remarks"
          value={rejectRemarks}
          onChange={(e) => setRejectRemarks(e.target.value)}
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setRejectTarget(null)}>Cancel</Button>
          <Button variant="danger" type="submit">Reject</Button>
        </div>
      </Form>
    </Modal>
  )
}
