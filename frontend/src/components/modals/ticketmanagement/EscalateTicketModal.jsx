import { Button, Form, Modal, Textarea } from '@/components/elements'

export function EscalateTicketModal({
  can,
  escalateOpen,
  setEscalateOpen,
  escalateReason,
  setEscalateReason,
  ticket,
  handleEscalateSubmit,
}) {
  return (
    <Modal
      open={escalateOpen}
      onClose={() => setEscalateOpen(false)}
      title={
        can('ticket.handoff.request')
          ? `Request L2 Escalation — ${ticket?.id || ''}`
          : can('ticket.escalate.request')
          ? `Request L1 Handoff — ${ticket?.id || ''}`
          : `Escalate ${ticket?.id || ''}`
      }
      description={
        can('ticket.handoff.request') || can('ticket.escalate.request')
          ? 'Requires Manager review and approval before reassignment.'
          : 'Alerts High-Permission Agents and Administrators immediately.'
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setEscalateOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="escalate-ticket-form" variant="danger">
            {can('ticket.handoff.request') || can('ticket.escalate.request')
              ? 'Submit for Manager Approval'
              : 'Confirm Escalation'}
          </Button>
        </>
      }
    >
      <Form id="escalate-ticket-form" onSubmit={handleEscalateSubmit} className="stack-sm">
        <Textarea
          label="Escalation Reason"
          placeholder="Customer SLA impact or blocker details..."
          value={escalateReason}
          onChange={(e) => setEscalateReason(e.target.value)}
          rows={3}
          required
        />
      </Form>
    </Modal>
  )
}
