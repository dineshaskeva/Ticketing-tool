import { Button, Form, Input, Modal, Textarea } from '@/components/elements'

export function AddProductModal({ addOpen, setAddOpen, addError, form, setForm, handleAdd }) {
  return (
    <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add ASKEVA Product / Website">
      <Form onSubmit={handleAdd} className="stack-md">
        {addError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{addError}</div>}
        <Input
          label="Product Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <Input
          label="Website URL"
          value={form.websiteUrl}
          onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
          placeholder="https://askeva.io/..."
          required
        />
        <Input
          label="Assigned Support Team"
          value={form.assignedTeam}
          onChange={(e) => setForm({ ...form, assignedTeam: e.target.value })}
        />
        <Textarea
          label="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
          <Button variant="primary" type="submit">Add Product</Button>
        </div>
      </Form>
    </Modal>
  )
}
