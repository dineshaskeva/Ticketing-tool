import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function EditInternalEmployeeModal({ editTarget, setEditTarget, handleEdit }) {
  return (
    <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Internal Employee">
      {editTarget && (
        <Form onSubmit={handleEdit} className="stack-md">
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
          <Select
            label="Role"
            value={editTarget.role}
            onChange={(e) => setEditTarget({ ...editTarget, role: e.target.value })}
            options={[
              { value: 'INTERNAL_SUPPORT_MANAGER', label: 'Internal Support Manager' },
              { value: 'INTERNAL_SUPPORT_L1', label: 'Internal Support L1' },
              { value: 'INTERNAL_SUPPORT_L2', label: 'Internal Support L2' },
            ]}
          />
          <Input
            label="Team Assignment"
            value={editTarget.team || ''}
            onChange={(e) => setEditTarget({ ...editTarget, team: e.target.value })}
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
