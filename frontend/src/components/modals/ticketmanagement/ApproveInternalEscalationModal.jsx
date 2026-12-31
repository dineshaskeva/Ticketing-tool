import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function ApproveInternalEscalationModal({
  l2Agents,
  approveTarget,
  setApproveTarget,
  targetL2Id,
  setTargetL2Id,
  approveRemarks,
  setApproveRemarks,
  handleApprove,
}) {
  return (
    <Modal open={Boolean(approveTarget)} onClose={() => setApproveTarget(null)} title="Approve L2 Escalation">
      <Form onSubmit={handleApprove} className="stack-md">
        <Select
          label="Assign to L2 Engineer"
          value={targetL2Id}
          onChange={(e) => setTargetL2Id(e.target.value)}
          options={l2Agents.map((a) => ({ value: a.id, label: a.name }))}
        />
        <Textarea
          label="Remarks (Optional)"
          value={approveRemarks}
          onChange={(e) => setApproveRemarks(e.target.value)}
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setApproveTarget(null)}>Cancel</Button>
          <Button variant="primary" type="submit">Approve Escalation</Button>
        </div>
      </Form>
    </Modal>
  )
}
