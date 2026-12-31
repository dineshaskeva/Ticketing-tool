import { Button, Form, Modal, Select } from '@/components/elements'
import { assignTenantPlan } from '@/redux/slices/platformSlice'
import { formatINR } from '@/utils/helpers/formatters'

export function ChangePlanModal({
  dispatch,
  plans,
  changePlanTarget,
  setChangePlanTarget,
  nextPlanId,
  setNextPlanId,
}) {
  return (
    <Modal
      open={Boolean(changePlanTarget)}
      onClose={() => setChangePlanTarget(null)}
      title={`Change Plan — ${changePlanTarget?.name || ''}`}
      size="md"
    >
      {changePlanTarget && (() => {
        const currentPlan = plans.find((p) => p.id === changePlanTarget.planId)
        const selectedPlan = plans.find((p) => p.id === nextPlanId) || plans[0]
        return (
          <Form
            onSubmit={(e) => {
              e.preventDefault()
              dispatch(assignTenantPlan(changePlanTarget.id, nextPlanId))
              setChangePlanTarget(null)
            }}
            className="stack-md"
          >
            {/* Business & Owner Summary */}
            <div className="stack-tight text-small rounded-3-border p-3-5 bg-surface-muted">
              <div className="bold text-strong-2">
                {changePlanTarget.name} <span className="text-muted normal">({changePlanTarget.industry})</span>
              </div>
              <div className="text-secondary">
                Owner: <span className="text-semibold-title">{changePlanTarget.ownerName}</span> · {changePlanTarget.ownerEmail}
              </div>
              <div className="text-secondary">
                Current Plan: <span className="text-semibold text-primary-dark">{currentPlan?.name || changePlanTarget.plan || 'Trial'}</span> · Status: <span className="text-semibold capitalize">{changePlanTarget.status}</span>
              </div>
            </div>

            <Select
              label="Select New Plan"
              value={nextPlanId}
              onChange={(e) => setNextPlanId(e.target.value)}
              options={plans.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
              }))}
            />

            {/* Selected Plan Details */}
            {selectedPlan && (
              <div className="text-small-stack-2-5 p-4 rounded-3 companies-name-panel-2">
                <div className="row between">
                  <span className="bold text-strong-2">{selectedPlan.name} Plan Details</span>
                  <span className="text-bold-primary-dark">
                    {formatINR(selectedPlan.monthlyPrice)}/mo · {formatINR(selectedPlan.annualPrice || selectedPlan.monthlyPrice * 10)}/yr
                  </span>
                </div>
                <div className="text-11px half-grid-tight text-body-2 companies-max-agents-grid">
                  <div>Max Agents: <strong>{selectedPlan.maxAgents}</strong></div>
                  <div>Departments: <strong>{selectedPlan.maxDepartments}</strong></div>
                  <div>Queues: <strong>{selectedPlan.maxQueues}</strong></div>
                  <div>Tickets/mo: <strong>{selectedPlan.maxTicketsPerMonth}</strong></div>
                  <div>Messages/mo: <strong>{selectedPlan.maxMessagesPerMonth}</strong></div>
                  <div>Modules: <strong>{(selectedPlan.enabledModules || []).length}</strong></div>
                </div>
                {Array.isArray(selectedPlan.enabledModules) && selectedPlan.enabledModules.length > 0 && (
                  <div className="wrap-pt-1 flex gap-1">
                    {selectedPlan.enabledModules.slice(0, 6).map((mod) => (
                      <span
                        key={mod}
                        className="companies-mod-label"
                      >
                        {mod}
                      </span>
                    ))}
                    {selectedPlan.enabledModules.length > 6 && (
                      <span className="text-10px-muted p-0-5x2">
                        +{selectedPlan.enabledModules.length - 6} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="justify-end flex-gap-2 pt-2-border-top-light">
              <Button variant="secondary" type="button" onClick={() => setChangePlanTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Submit &amp; Update Plan
              </Button>
            </div>
          </Form>
        )
      })()}
    </Modal>
  )
}
