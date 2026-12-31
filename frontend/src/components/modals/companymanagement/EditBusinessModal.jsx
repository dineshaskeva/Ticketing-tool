import { Button, Form, Input, Modal, Select } from '@/components/elements'

export function EditBusinessModal({
  plans,
  industries,
  editTarget,
  setEditTarget,
  editError,
  handleEditSave,
}) {
  return (
    <Modal
      open={Boolean(editTarget)}
      onClose={() => setEditTarget(null)}
      title="Edit Business Details"
    >
      {editTarget && (
        <Form onSubmit={handleEditSave} className="stack-md">
          {editError && (
            <div className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel">
              {editError}
            </div>
          )}
          <Input
            label="Organization Name"
            value={editTarget.name}
            onChange={(e) => setEditTarget({ ...editTarget, name: e.target.value })}
            required
          />
          <div className="grid-1 gap-3 form-grid">
            <Select
              label="Industry"
              value={editTarget.industry}
              onChange={(e) => setEditTarget({ ...editTarget, industry: e.target.value })}
              options={industries.map((i) => ({ value: i, label: i }))}
            />
            <Select
              label="Plan"
              value={editTarget.planId}
              onChange={(e) => setEditTarget({ ...editTarget, planId: e.target.value })}
              options={plans.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
          <div className="grid-1 gap-3 form-grid">
            <Input
              label="Business Owner Name"
              value={editTarget.ownerName}
              onChange={(e) => setEditTarget({ ...editTarget, ownerName: e.target.value })}
              required
            />
            <Input
              label="Phone"
              value={editTarget.phone || ''}
              onChange={(e) => setEditTarget({ ...editTarget, phone: e.target.value })}
            />
          </div>
          <Input
            label="Location"
            value={editTarget.location || ''}
            onChange={(e) => setEditTarget({ ...editTarget, location: e.target.value })}
          />
          <div className="justify-end flex-gap-2 pt-2">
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
