import { Button, Form, Modal } from '@/components/elements'
import dayjs from 'dayjs'
import { LeadFormFields } from '@/components/modals/leadmanagement/LeadFormFields'

export function AddLeadModal({ addOpen, setAddOpen, formError, form, setForm, handleAdd }) {
  return (
    <Modal
      open={addOpen}
      onClose={() => setAddOpen(false)}
      title="Add SaaS Lead"
      description="Fields marked * are mandatory."
      size="2xl"
      footer={
        <>
          <Button variant="secondary" onClick={() => setAddOpen(false)}>
            Cancel
          </Button>
          <Button type="submit" form="add-lead-form">
            Save Lead
          </Button>
        </>
      }
    >
      <Form id="add-lead-form" onSubmit={handleAdd} className="stack-md">
        <LeadFormFields
          lead={form}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          minFollowUpDate={dayjs().format('YYYY-MM-DD')}
        />
        {formError && (
          <div role="alert" className="text-small bg-danger-50 text-danger-700 rounded-3 p-3-border-danger-200">
            {formError}
          </div>
        )}
      </Form>
    </Modal>
  )
}
