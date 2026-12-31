import { Button, Form, Input, Modal, Select } from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'

export function EditMemberModal({
  editingUser,
  setEditingUser,
  editName,
  setEditName,
  editPhone,
  setEditPhone,
  editTier,
  setEditTier,
  editSkills,
  setEditSkills,
  handleSaveEdit,
}) {
  return (
    <Modal
      open={Boolean(editingUser)}
      onClose={() => setEditingUser(null)}
      title="Edit Team Member"
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => setEditingUser(null)}>
            Cancel
          </Button>
          <Button type="submit" form="edit-team-form">
            Save Changes
          </Button>
        </>
      }
    >
      <Form id="edit-team-form" onSubmit={handleSaveEdit} className="stack-md">
        <Input
          label="Full Name"
          value={editName}
          onChange={(e) => setEditName(e.target.value)}
          required
        />
        <Input
          label="Phone Number"
          value={editPhone}
          onChange={(e) => setEditPhone(e.target.value)}
        />
        {editingUser && isAgentRole(normalizeRole(editingUser.role, editingUser.tier)) && (
          <>
            <Select
              label="Agent Tier"
              value={editTier}
              onChange={(e) => setEditTier(e.target.value)}
              options={[
                { value: 'L1', label: 'Agent L1 (High Priority)' },
                { value: 'L2', label: 'Agent L2 (Medium / Low Priority)' },
              ]}
            />
            <Input
              label="Skills (comma-separated)"
              value={editSkills}
              onChange={(e) => setEditSkills(e.target.value)}
            />
          </>
        )}
      </Form>
    </Modal>
  )
}
