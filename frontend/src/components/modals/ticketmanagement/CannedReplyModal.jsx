import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { getCannedReplyCategories } from '@/utils/entities/ticketUtils'

const CATEGORY_OPTIONS = getCannedReplyCategories()

export function CannedReplyModal({
  modalOpen,
  setModalOpen,
  editingItem,
  title,
  setTitle,
  category,
  setCategory,
  body,
  setBody,
  handleSave,
}) {
  return (
    <Modal
      open={modalOpen}
      onClose={() => setModalOpen(false)}
      title={editingItem ? 'Edit Canned Reply' : 'Create Canned Reply'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="canned-reply-form">
            Save Template
          </Button>
        </>
      }
    >
      <Form id="canned-reply-form" onSubmit={handleSave} className="stack-md">
        <div className="grid-1 gap-4 form-grid-wide">
          <Input
            label="Template Title"
            placeholder="e.g., Requesting HAR Logs"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={CATEGORY_OPTIONS}
          />
        </div>
        <Textarea
          label="Message Body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={5}
          hint="Use {{customerName}} and {{ticketId}} placeholders"
          required
        />
      </Form>
    </Modal>
  )
}
