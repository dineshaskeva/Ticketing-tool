import { Button, Form, Modal, Select, Textarea } from '@/components/elements'

export function RequestEscalationModal({
  isL1,
  myEligibleTickets,
  open,
  setOpen,
  ticketId,
  setTicketId,
  reason,
  setReason,
  diagnostics,
  setDiagnostics,
  error,
  handleSubmit,
}) {
  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title={isL1 ? 'Request L2 Escalation' : 'Request L1 Handoff'}
      description="Requests go to your Manager for approval. Direct reassignment is disabled."
    >
      <Form onSubmit={handleSubmit} className="stack-md">
        {error && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{error}</div>}
        <Select
          label="Select Assigned Ticket"
          value={ticketId}
          onChange={(e) => setTicketId(e.target.value)}
          options={myEligibleTickets.map((t) => ({
            value: t.id,
            label: `${t.id} — ${t.title}`,
          }))}
        />
        <Textarea
          label="Mandatory Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explain why this ticket needs Manager-approved escalation/handoff..."
          rows={3}
          required
        />
        <Textarea
          label="Diagnostics / Notes (Optional)"
          value={diagnostics}
          onChange={(e) => setDiagnostics(e.target.value)}
          placeholder="Steps tried, logs, or reproduction context..."
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Submit to Manager</Button>
        </div>
      </Form>
    </Modal>
  )
}
