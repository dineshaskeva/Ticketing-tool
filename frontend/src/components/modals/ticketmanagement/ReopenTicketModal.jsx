import { Button, Modal, Textarea } from '@/components/elements'

export function ReopenTicketModal({
  reopenOpen,
  setReopenOpen,
  reopenMode,
  reopenReason,
  setReopenReason,
  reopenError,
  setReopenError,
  handleConfirmReopen,
}) {
  return (
    <Modal
      open={reopenOpen}
      onClose={() => setReopenOpen(false)}
      title={reopenMode === 'not_fixed' ? 'Report Not Fixed' : 'Reopen Ticket'}
      footer={
        <>
          <Button variant="secondary" onClick={() => setReopenOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirmReopen}>Confirm</Button>
        </>
      }
    >
      <Textarea
        label="Reason"
        placeholder="Describe what still needs attention..."
        value={reopenReason}
        onChange={(e) => {
          setReopenReason(e.target.value)
          setReopenError('')
        }}
        error={reopenError}
        rows={3}
        required
      />
    </Modal>
  )
}
