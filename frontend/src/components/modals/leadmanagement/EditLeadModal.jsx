import { Button, Form, Modal } from '@/components/elements'
import { LeadFormFields } from '@/components/modals/leadmanagement/LeadFormFields'

export function EditLeadModal({ editTarget, setEditTarget, handleEditSave }) {
  return (
    <Modal
      open={Boolean(editTarget)}
      onClose={() => setEditTarget(null)}
      title="Edit Lead"
      description="Fields marked * are mandatory."
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => setEditTarget(null)}>
            Cancel
          </Button>
          <Button type="submit" form="edit-lead-form">
            Update Lead
          </Button>
        </>
      }
    >
      {editTarget && (
        <Form id="edit-lead-form" onSubmit={handleEditSave} className="stack-md">
          <LeadFormFields
            lead={editTarget}
            onChange={(patch) => setEditTarget((prev) => ({ ...prev, ...patch }))}
          />
        </Form>
      )}
    </Modal>
  )
}
