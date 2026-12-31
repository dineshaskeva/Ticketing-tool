import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { getLeadStatuses } from '@/utils/entities/leadUtils'

const LEAD_STATUSES = getLeadStatuses()

export function EditLeadModal({ leadSources, editTarget, setEditTarget, handleEditSave }) {
  return (
    <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit Lead">
      {editTarget && (
        <Form onSubmit={handleEditSave} className="stack-md">
          <div className="grid-1 gap-3 form-grid">
            <Input
              label="Business Name"
              value={editTarget.businessName}
              onChange={(e) => setEditTarget({ ...editTarget, businessName: e.target.value })}
              required
            />
            <Input
              label="Contact Person"
              value={editTarget.contactPerson}
              onChange={(e) => setEditTarget({ ...editTarget, contactPerson: e.target.value })}
              required
            />
          </div>
          <div className="grid-1 gap-3 three-column-grid-tight">
            <Select
              label="Source"
              value={editTarget.leadSource}
              onChange={(e) => setEditTarget({ ...editTarget, leadSource: e.target.value })}
              options={leadSources.map((s) => ({ value: s, label: s }))}
            />
            <Select
              label="Status"
              value={editTarget.status}
              onChange={(e) => setEditTarget({ ...editTarget, status: e.target.value })}
              options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))}
            />
            <Input
              label="Follow-Up Date"
              type="date"
              value={editTarget.followUpDate || ''}
              onChange={(e) => setEditTarget({ ...editTarget, followUpDate: e.target.value })}
            />
          </div>
          <Textarea
            label="Remarks"
            value={editTarget.remarks || ''}
            onChange={(e) => setEditTarget({ ...editTarget, remarks: e.target.value })}
            rows={2}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Update Lead
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
