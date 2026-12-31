import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function PriorityRequestModal({
  reqPriorityOpen,
  setReqPriorityOpen,
  reqPriorityVal,
  setReqPriorityVal,
  reqPriorityReason,
  setReqPriorityReason,
  handleRequestPriorityChange,
}) {
  return (
    <Modal
      open={reqPriorityOpen}
      onClose={() => setReqPriorityOpen(false)}
      title="Request Priority Change"
      description="Agents cannot modify priority directly. Send a justification note to your Team Lead."
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setReqPriorityOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="req-priority-form">
            Send Request to TL
          </Button>
        </>
      }
    >
      <Form id="req-priority-form" onSubmit={handleRequestPriorityChange} className="stack-md">
        <Select
          label="Suggested Priority"
          value={reqPriorityVal}
          onChange={(e) => setReqPriorityVal(e.target.value)}
          options={[
            { value: 'high', label: 'High' },
            { value: 'medium', label: 'Medium' },
            { value: 'low', label: 'Low' },
          ]}
        />
        <Textarea
          label="Reason"
          placeholder="Explain customer urgency or scope impact..."
          value={reqPriorityReason}
          onChange={(e) => setReqPriorityReason(e.target.value)}
          rows={3}
          required
        />
      </Form>
    </Modal>
  )
}
