import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function ReturnToL1Modal({
  returnOpen,
  setReturnOpen,
  returnL1Id,
  setReturnL1Id,
  returnRemarks,
  setReturnRemarks,
  returnError,
  l1Agents,
  handleReturnToL1,
}) {
  return (
    <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Return Ticket to L1">
      <Form onSubmit={handleReturnToL1} className="stack-md">
        {returnError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{returnError}</div>}
        <Select
          label="Select L1 Agent"
          value={returnL1Id}
          onChange={(e) => setReturnL1Id(e.target.value)}
          options={l1Agents.map((a) => ({ value: a.id, label: a.name }))}
        />
        <Textarea
          label="Mandatory Return Remarks"
          value={returnRemarks}
          onChange={(e) => setReturnRemarks(e.target.value)}
          placeholder="Technical findings and next steps for L1..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setReturnOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Return to L1</Button>
        </div>
      </Form>
    </Modal>
  )
}
