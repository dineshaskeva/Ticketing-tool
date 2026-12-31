import { Button, Form, Input, Modal, Textarea } from '@/components/elements'

export function QuickReplyModal({
  modalOpen,
  setModalOpen,
  qrTitle,
  setQrTitle,
  qrBody,
  setQrBody,
  handleAddQuickReply,
}) {
  return (
    <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Quick Reply" size="md">
      <Form onSubmit={handleAddQuickReply} className="stack-md">
        <Input
          label="Title *"
          placeholder="e.g., Requesting Order ID"
          value={qrTitle}
          onChange={(e) => setQrTitle(e.target.value)}
          required
        />
        <Textarea
          label="Message *"
          placeholder="Hi {{customerName}}, could you share your order ID?"
          value={qrBody}
          onChange={(e) => setQrBody(e.target.value)}
          rows={3}
          required
        />
        <div className="justify-end flex-gap-2 pt-2-border-top-light">
          <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit">Save Quick Reply</Button>
        </div>
      </Form>
    </Modal>
  )
}
