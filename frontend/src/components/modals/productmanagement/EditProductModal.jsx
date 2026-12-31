import { Button, Form, Input, Modal, Textarea } from '@/components/elements'

export function EditProductModal({ editTarget, setEditTarget, handleEdit }) {
  return (
    <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Product / Website">
      {editTarget && (
        <Form onSubmit={handleEdit} className="stack-md">
          <Input
            label="Product Name"
            value={editTarget.name}
            onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
            required
          />
          <Input
            label="Website URL"
            value={editTarget.websiteUrl}
            onChange={(e) => setEditTarget({ ...editTarget, websiteUrl: e.target.value })}
            required
          />
          <Input
            label="Assigned Team"
            value={editTarget.assignedTeam}
            onChange={(e) => setEditTarget({ ...editTarget, assignedTeam: e.target.value })}
          />
          <Textarea
            label="Description"
            value={editTarget.description || ''}
            onChange={(e) => setEditTarget({ ...editTarget, description: e.target.value })}
            rows={2}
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
