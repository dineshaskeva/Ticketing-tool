import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function EditInternalCustomerModal({
  products,
  editTarget,
  setEditTarget,
  handleEdit,
}) {
  return (
    <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Customer">
      {editTarget && (
        <Form onSubmit={handleEdit} className="stack-md">
          <Input
            label="Customer Name"
            value={editTarget.name}
            onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
            required
          />
          <Input
            label="Phone"
            value={editTarget.phone || ''}
            onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
          />
          <Input
            label="Company Name"
            value={editTarget.companyName || ''}
            onChange={(e) => setEditTarget({ ...editTarget, companyName: e.target.value })}
          />
          <Select
            label="Product / Website"
            value={editTarget.productId}
            onChange={(e) => setEditTarget({ ...editTarget, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Changes</Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
