import { Button, FilePicker, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { Paperclip, X } from 'lucide-react'
import { getSupportSubcategories } from '@/utils/entities/helpCenterUtils'

const SUBCATEGORIES = getSupportSubcategories()

export function RaiseSupportTicketModal({
  raiseOpen,
  setRaiseOpen,
  subject,
  setSubject,
  category,
  setCategory,
  subcategory,
  setSubcategory,
  priority,
  setPriority,
  description,
  setDescription,
  attachments,
  setAttachments,
  attachError,
  handleAttachmentSelect,
  handleCreate,
}) {
  return (
    <Modal
      open={raiseOpen}
      onClose={() => setRaiseOpen(false)}
      title="Raise ASKEVA Platform Support Ticket"
      description="Submit a software issue or configuration request to the ASKEVA Platform Support team."
    >
      <Form onSubmit={handleCreate} className="stack-md">
        <Input
          label="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g., Unable to configure WhatsApp webhook"
          required
        />
        <div className="grid-1 gap-3 three-column-grid-tight">
          <Select
            label="Category"
            value={category}
            onChange={(e) => {
              const nextCat = e.target.value
              setCategory(nextCat)
              setSubcategory(SUBCATEGORIES[nextCat]?.[0] || '')
            }}
            options={Object.keys(SUBCATEGORIES).map((c) => ({ value: c, label: c }))}
          />
          <Select
            label="Subcategory"
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            options={(SUBCATEGORIES[category] || []).map((sc) => ({ value: sc, label: sc }))}
          />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            options={[
              { value: 'HIGH', label: 'HIGH' },
              { value: 'MEDIUM', label: 'MEDIUM' },
              { value: 'LOW', label: 'LOW' },
            ]}
          />
        </div>
        <Textarea
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the ASKEVA Ticketing Tool issue..."
          rows={3}
          required
        />

        {/* File Attachment Support (Change 53) */}
        <div className="stack-xs">
          <label className="text-small block text-semibold text-body-2">
            Attachments (Screenshots, Screen Recordings, Error Logs · Max 10 MB)
          </label>
          <FilePicker
            size="sm"
            className="full-width"
            leftIcon={<Paperclip className="icon-md text-primary" />}
            multiple
            accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,.log,.txt,.json"
            onChange={handleAttachmentSelect}
          >
            Attach PNG, JPG, WEBP, MP4, WEBM, LOG, TXT, or JSON
          </FilePicker>
          {attachError && <div className="text-small text-danger-600">{attachError}</div>}
          {attachments.length > 0 && (
            <div className="field-stack">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="row text-small rounded-2-border between bg-surface-muted help-center-name-panel"
                >
                  <span className="ellipsis medium text-title">
                    {att.name} ({att.sizeKb} KB)
                  </span>
                  <Button
                    variant="plain"
                    onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                    className="delete-button"
                  >
                    <X className="icon-sm" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setRaiseOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Submit Ticket</Button>
        </div>
      </Form>
    </Modal>
  )
}
