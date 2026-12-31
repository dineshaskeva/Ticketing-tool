import { Button, Modal, Textarea } from '@/components/elements'

export function PortalReopenModal({
  reopenModalTicketId,
  setReopenModalTicketId,
  reopenReason,
  setReopenReason,
  handleConfirmReopen,
}) {
  return (
    <Modal
      open={Boolean(reopenModalTicketId)}
      onClose={() => setReopenModalTicketId(null)}
      title="Reopen Ticket"
      description="Tell us what is still not fixed so our team can continue working on it."
      size="sm"
    >
      <div className="stack-md">
        <Textarea
          bare
          rows={3}
          value={reopenReason}
          onChange={(e) => setReopenReason(e.target.value)}
          placeholder="Mandatory reason for reopening..."
          className="full-width"
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" onClick={() => setReopenModalTicketId(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={!reopenReason.trim()}
            onClick={handleConfirmReopen}
          >
            Confirm Reopen
          </Button>
        </div>
      </div>
    </Modal>
  )
}
