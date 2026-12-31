import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { getInternalPriorities, getInternalSources } from '@/utils/entities/internalSupportUtils'

const INTERNAL_PRIORITIES = getInternalPriorities()

const INTERNAL_SOURCES = getInternalSources()

export function CustomerTicketModal({
  ticketForCustomer,
  setTicketForCustomer,
  tkForm,
  setTkForm,
  handleCreateTicket,
}) {
  return (
    <Modal
      open={Boolean(ticketForCustomer)}
      onClose={() => setTicketForCustomer(null)}
      title={`New Ticket for ${ticketForCustomer?.name || ''}`}
    >
      <Form onSubmit={handleCreateTicket} className="stack-md">
        <Input
          label="Subject"
          value={tkForm.subject}
          onChange={(e) => setTkForm({ ...tkForm, subject: e.target.value })}
          required
        />
        <Textarea
          label="Description"
          value={tkForm.description}
          onChange={(e) => setTkForm({ ...tkForm, description: e.target.value })}
          rows={3}
        />
        <div className="half-grid">
          <Select
            label="Priority"
            value={tkForm.priority}
            onChange={(e) => setTkForm({ ...tkForm, priority: e.target.value })}
            options={INTERNAL_PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <Select
            label="Source"
            value={tkForm.source}
            onChange={(e) => setTkForm({ ...tkForm, source: e.target.value })}
            options={INTERNAL_SOURCES.map((s) => ({ value: s, label: s }))}
          />
        </div>
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setTicketForCustomer(null)}>Cancel</Button>
          <Button variant="primary" type="submit">Create Ticket</Button>
        </div>
      </Form>
    </Modal>
  )
}
