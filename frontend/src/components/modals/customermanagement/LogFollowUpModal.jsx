import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'

export function LogFollowUpModal({
  tickets,
  addOpen,
  setAddOpen,
  error,
  ticketId,
  setTicketId,
  followUpDate,
  setFollowUpDate,
  remarks,
  setRemarks,
  handleAdd,
}) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Log Enquiry Follow-up">
      <Form onSubmit={handleAdd} className="stack-md">
        {error && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{error}</div>}
        <Select
          label="Enquiry / Ticket"
          value={ticketId}
          onChange={(e) => setTicketId(e.target.value)}
          options={tickets.map((t) => ({ value: t.id, label: `${t.id} — ${t.subject}` }))}
        />
        <Input
          label="Follow-up Date"
          type="date"
          value={followUpDate}
          onChange={(e) => setFollowUpDate(e.target.value)}
          required
        />
        <Textarea
          label="Follow-up Remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Summary of customer call/update and next steps..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Save Follow-up</Button>
        </div>
      </Form>
    </Modal>
  )
}
