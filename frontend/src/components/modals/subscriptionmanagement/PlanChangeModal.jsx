import { Button, Form, Modal, Select, Textarea } from '@/components/elements'
import { formatINR } from '@/utils/helpers/formatters'

export function PlanChangeModal({
  plans,
  requestOpen,
  setRequestOpen,
  reqPlanId,
  setReqPlanId,
  reqCycle,
  setReqCycle,
  reqNotes,
  setReqNotes,
  reqError,
  handlePlanRequestSubmit,
}) {
  return (
    <Modal
      open={requestOpen}
      onClose={() => setRequestOpen(false)}
      title="Request Plan Change"
      description="Your plan change request will be reviewed by ASKEVA Super Admin before activation."
    >
      <Form onSubmit={handlePlanRequestSubmit} className="stack-md">
        {reqError && (
          <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{reqError}</div>
        )}
        <div className="grid-1 gap-3 form-grid">
          <Select
            label="Select Plan"
            value={reqPlanId}
            onChange={(e) => setReqPlanId(e.target.value)}
            options={plans.map((p) => ({
              value: p.id,
              label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
            }))}
          />
          <Select
            label="Billing Cycle"
            value={reqCycle}
            onChange={(e) => setReqCycle(e.target.value)}
            options={[
              { value: 'Monthly', label: 'Monthly' },
              { value: 'Annual', label: 'Annual' },
            ]}
          />
        </div>
        <Textarea
          label="Notes (Optional)"
          value={reqNotes}
          onChange={(e) => setReqNotes(e.target.value)}
          rows={2}
        />
        <div className="justify-end flex-gap-2">
          <Button variant="secondary" type="button" onClick={() => setRequestOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Submit for Approval
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
