import { Button, FileDropzone, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import {
  getInternalCategories,
  getInternalPriorities,
  getInternalSources,
} from '@/utils/entities/internalSupportUtils'

const INTERNAL_CATEGORIES = getInternalCategories()

const INTERNAL_PRIORITIES = getInternalPriorities()

const INTERNAL_SOURCES = getInternalSources()

export function CreateInternalTicketModal({
  customers,
  products,
  isManager,
  createOpen,
  setCreateOpen,
  createError,
  form,
  setForm,
  allAgents,
  handleCreate,
}) {
  return (
    <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Internal Product Ticket" size="lg">
      <Form onSubmit={handleCreate} className="stack-md">
        {createError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{createError}</div>}
        <div className="grid-1 gap-3 form-grid">
          <Select
            label="Customer"
            value={form.customerId}
            onChange={(e) => setForm({ ...form, customerId: e.target.value })}
            options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.companyName || c.email})` }))}
          />
          <Select
            label="Product / Website"
            value={form.productId}
            onChange={(e) => setForm({ ...form, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: p.name }))}
          />
        </div>
        <Input
          label="Subject"
          value={form.subject}
          onChange={(e) => setForm({ ...form, subject: e.target.value })}
          required
        />
        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
        />
        <div className="grid-1 gap-3 three-column-grid-tight">
          <Select
            label="Category"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            options={INTERNAL_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Select
            label="Priority"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            options={INTERNAL_PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <Select
            label="Source"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            options={INTERNAL_SOURCES.map((s) => ({ value: s, label: s }))}
          />
        </div>
        {isManager && (
          <Select
            label="Assign Agent (Optional)"
            value={form.assigneeId}
            onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
            options={[
              { value: '', label: 'Unassigned (Queue)' },
              ...allAgents.map((a) => ({
                value: a.id,
                label: `${a.name} (${a.role === 'INTERNAL_SUPPORT_L1' ? 'L1' : 'L2'})`,
              })),
            ]}
          />
        )}
        <FileDropzone
          files={form.attachments}
          onChange={(files) => setForm({ ...form, attachments: files })}
          label="Attachments"
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Create Ticket
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
