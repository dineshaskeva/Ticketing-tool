import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function ApproveEscalationModal({
  approveTarget,
  setApproveTarget,
  selectedAgentId,
  setSelectedAgentId,
  approveRemarks,
  setApproveRemarks,
  handleConfirmApprove,
  eligibleForApprove,
}) {
  return (
    <Modal
      open={Boolean(approveTarget)}
      onClose={() => setApproveTarget(null)}
      title={`Approve ${approveTarget?.type === 'L2_TO_L1_ESCALATION' ? 'L2-to-L1 Escalation' : 'L1-to-L2 Handoff'}`}
    >
      <Form onSubmit={handleConfirmApprove} className="stack-md">
        <Select
          label={`Assign to Eligible ${approveTarget?.toTier || 'L1'} Agent`}
          value={selectedAgentId}
          onChange={(e) => setSelectedAgentId(e.target.value)}
          options={eligibleForApprove.map((u) => ({
            value: u.id,
            label: `${u.name} (${u.tier || u.role})`,
          }))}
        />
        <Textarea
          label="Approval Remarks (Optional)"
          value={approveRemarks}
          onChange={(e) => setApproveRemarks(e.target.value)}
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setApproveTarget(null)}>Cancel</Button>
          <Button variant="primary" type="submit">Approve &amp; Reassign</Button>
        </div>
      </Form>
    </Modal>
  )
}
