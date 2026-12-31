import { Button, Modal, Textarea } from '@/components/elements'

export function ReopenTrackedTicketModal({
  reopenOpen,
  setReopenOpen,
  reopenMode,
  reopenReason,
  setReopenReason,
  reopenError,
  setReopenError,
  ticket,
  handleConfirmReopen,
}) {
  return (
    <Modal
      open={reopenOpen}
      onClose={() => setReopenOpen(false)}
      title={
        reopenMode === 'not_fixed'
          ? `Report Not Fixed (${ticket?.id || ''})`
          : `Reopen ${ticket?.id || ''}`
      }
      description="Tell us what is still unresolved so your support engineer can resume work immediately."
      footer={
        <>
          <Button variant="secondary" onClick={() => setReopenOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleConfirmReopen}>
            {reopenMode === 'not_fixed' ? 'Return to In Progress' : 'Confirm Reopen'}
          </Button>
        </>
      }
    >
      <Textarea
        label="Reason for reopening"
        placeholder="e.g., The issue recurred after today's deployment..."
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
