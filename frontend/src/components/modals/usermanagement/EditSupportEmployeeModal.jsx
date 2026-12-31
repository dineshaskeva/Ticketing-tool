import { Button, Form, Input, Modal } from '@/components/elements'

export function EditSupportEmployeeModal({ editTarget, setEditTarget, handleEditSave }) {
  return (
    <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Support Employee">
      {editTarget && (
        <Form onSubmit={handleEditSave} className="stack-md">
          <Input
            label="Full Name"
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
            label="Role Title"
            value={editTarget.roleTitle || ''}
            onChange={(e) => setEditTarget({ ...editTarget, roleTitle: e.target.value })}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
