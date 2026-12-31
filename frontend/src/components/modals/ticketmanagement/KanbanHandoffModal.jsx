import { Button, Form, Input, Modal, Textarea } from '@/components/elements'

export function KanbanHandoffModal({
  devPromptTicket,
  setDevPromptTicket,
  devModule,
  setDevModule,
  devDesc,
  setDevDesc,
  devLogs,
  setDevLogs,
  devSteps,
  setDevSteps,
  handleConfirmDevBlueprint,
}) {
  return (
    <Modal
      open={Boolean(devPromptTicket)}
      onClose={() => setDevPromptTicket(null)}
      title={`Developer Handoff Required (${devPromptTicket?.id || ''})`}
      description="Blueprint gate: summarize the issue, diagnostic logs, and steps to reproduce before requesting developer approval."
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setDevPromptTicket(null)}>
            Cancel
          </Button>
          <Button type="submit" form="kanban-dev-blueprint-form">
            Submit Request
          </Button>
        </>
      }
    >
      <Form id="kanban-dev-blueprint-form" onSubmit={handleConfirmDevBlueprint} className="stack-form">
        <Input
          label="Target Module"
          placeholder="e.g., auth-jwt / webhook-worker"
          value={devModule}
          onChange={(e) => setDevModule(e.target.value)}
          required
        />
        <Textarea
          label="Troubleshooting Notes"
          placeholder="What did L1/L2 already verify?"
          value={devDesc}
          onChange={(e) => setDevDesc(e.target.value)}
          rows={2}
          required
        />
        <Textarea
          label="Steps to Reproduce"
          placeholder="1. Open... 2. Click... 3. Observe error"
          value={devSteps}
          onChange={(e) => setDevSteps(e.target.value)}
          rows={2}
          required
        />
        <Textarea
          label="Error Logs / Payload"
          placeholder="Paste stack trace or request ID..."
          value={devLogs}
          onChange={(e) => setDevLogs(e.target.value)}
          rows={2}
          required
        />
      </Form>
    </Modal>
  )
}
