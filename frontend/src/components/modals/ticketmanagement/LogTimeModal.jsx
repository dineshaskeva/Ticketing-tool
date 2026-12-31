import { Button, Form, Input, Modal, Textarea } from '@/components/elements'
import { Clock } from 'lucide-react'

export function LogTimeModal({
  timeModalOpen,
  setTimeModalOpen,
  timeMins,
  setTimeMins,
  timeNote,
  setTimeNote,
  handleLogManualTime,
}) {
  return (
    <Modal
      open={timeModalOpen}
      onClose={() => setTimeModalOpen(false)}
      title="Log Work Time"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setTimeModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="manual-time-form" leftIcon={<Clock className="icon-sm" />}>
            Log Time
          </Button>
        </>
      }
    >
      <Form id="manual-time-form" onSubmit={handleLogManualTime} className="stack-form">
        <Input
          label="Duration (minutes)"
          type="number"
          min="1"
          value={timeMins}
          onChange={(e) => setTimeMins(e.target.value)}
          required
        />
        <Textarea
          label="Work Note"
          placeholder="e.g., Reproduced webhook retry loop & inspected logs"
          value={timeNote}
          onChange={(e) => setTimeNote(e.target.value)}
          rows={2}
        />
      </Form>
    </Modal>
  )
}
