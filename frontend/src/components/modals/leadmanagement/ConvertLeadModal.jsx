import { Button, Form, Modal, Select } from '@/components/elements'
import { CheckCircle2 } from 'lucide-react'

export function ConvertLeadModal({
  plans,
  convertTarget,
  setConvertTarget,
  convertPlanId,
  setConvertPlanId,
  convertError,
  handleConvert,
}) {
  return (
    <Modal
      open={Boolean(convertTarget)}
      onClose={() => setConvertTarget(null)}
      title="Convert Lead to 14-Day Trial Tenant"
      description={`Onboard ${convertTarget?.businessName} and create Business Owner login for ${convertTarget?.email}.`}
    >
      {convertTarget && (
        <Form onSubmit={handleConvert} className="stack-md">
          {convertError && (
            <div className="text-small medium bg-danger-50 text-danger-700 rounded-3 leads-convert-error-panel">
              {convertError}
            </div>
          )}
          <Select
            label="Select Initial 14-Day Trial Plan"
            value={convertPlanId}
            onChange={(e) => setConvertPlanId(e.target.value)}
            options={plans.map((p) => ({ value: p.id, label: p.name }))}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setConvertTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" leftIcon={<CheckCircle2 className="icon-md" />}>
              Convert &amp; Onboard
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
