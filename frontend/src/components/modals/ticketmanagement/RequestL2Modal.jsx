import { Button, Form, Modal, Textarea } from '@/components/elements'

export function RequestL2Modal({
  escOpen,
  setEscOpen,
  escReason,
  setEscReason,
  escDiagnostics,
  setEscDiagnostics,
  escError,
  handleRequestEscalation,
}) {
  return (
    <Modal open={escOpen} onClose={() => setEscOpen(false)} title="Request L2 Assistance">
      <Form onSubmit={handleRequestEscalation} className="stack-md">
        {escError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{escError}</div>}
        <Textarea
          label="Mandatory Escalation Reason"
          value={escReason}
          onChange={(e) => setEscReason(e.target.value)}
          placeholder="Why does this ticket require L2 technical investigation?"
          rows={2}
          required
        />
        <Textarea
          label="Mandatory Diagnostics / Findings"
          value={escDiagnostics}
          onChange={(e) => setEscDiagnostics(e.target.value)}
          placeholder="Steps already tried, logs, or reproduction details..."
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setEscOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Submit Escalation Request</Button>
        </div>
      </Form>
    </Modal>
  )
}
