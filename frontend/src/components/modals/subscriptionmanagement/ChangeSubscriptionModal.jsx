import { Radio } from 'antd'
import { Button, Form, Modal } from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { formatINR } from '@/utils/helpers/formatters'

export function ChangeSubscriptionModal({
  plans,
  editingTenant,
  setEditingTenant,
  nextPlanId,
  setNextPlanId,
  billingCycle,
  setBillingCycle,
  handleSave,
}) {
  return (
    <Modal
      open={Boolean(editingTenant)}
      onClose={() => setEditingTenant(null)}
      title={editingTenant ? `Change Subscription — ${editingTenant.name}` : 'Change Subscription'}
      size="lg"
      footer={
        <div className="row justify-end wrap-gap-2 full-width">
          <Button variant="secondary" onClick={() => setEditingTenant(null)}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            type="button"
            onClick={() => handleSave(null, true)}
          >
            Schedule at Renewal
          </Button>
          <Button type="submit" form="change-plan-form">
            Apply Plan Change
          </Button>
        </div>
      }
    >
      <Form id="change-plan-form" onSubmit={(e) => handleSave(e, false)} className="stack-md">
        <div className="stack-xs">
          <div className="text-small text-semibold text-body-2">Billing Cycle</div>
          <Radio.Group
            value={billingCycle}
            onChange={(e) => setBillingCycle(e.target.value)}
            options={[
              { value: 'Monthly', label: 'Monthly' },
              { value: 'Annual', label: 'Annual (2 months free)' },
            ]}
          />
        </div>

        <div className="stack-sm-tight">
          {plans.filter((p) => p.status !== 'inactive').map((p, idx) => {
            const currentIdx = plans.findIndex((cp) => cp.id === editingTenant?.planId)
            // A trial has not bought any plan, so none is "Current" yet
            const isTrial = editingTenant?.status === 'trial'
            const isCurrent = !isTrial && p.id === editingTenant?.planId
            const isSelected = p.id === nextPlanId
            const relation = isCurrent ? 'Current' : idx > currentIdx ? 'Upgrade' : 'Downgrade'
            const price = billingCycle === 'Annual' ? p.annualPrice : p.monthlyPrice
            return (
              <Button
                key={p.id}
                variant="plain"
                onClick={() => setNextPlanId(p.id)}
                className={cn(
                  'row smooth-all-p-3-5-outlined-rounded-3 between gap-3 full-width subscriptions-next-plan-id-button',
                  isSelected
                    ? 'subscriptions-next-plan-id-button-selected'
                    : 'choice-idle'
                )}
              >
                <div className="stack-tight">
                  <div className="row gap-2">
                    <span className="text-body bold text-strong-2">{p.name}</span>
                    {!isTrial && <span
                      className={cn(
                        'text-10px text-semibold p-0-5x2 rounded-1-5',
                        isCurrent
                          ? 'text-success-700 bg-success-50'
                          : relation === 'Upgrade'
                          ? 'bg-sky-50-sky-700'
                          : 'text-warning-700 bg-warning-50'
                      )}
                    >
                      {relation}
                    </span>}
                  </div>
                  <div className="text-11px text-muted">
                    Depts: <strong>{p.maxDepartments}</strong> · Agents: <strong>{p.maxAgents}</strong> · Queues:{' '}
                    <strong>{p.maxQueues}</strong> · Tickets/mo: <strong>{p.maxTicketsPerMonth?.toLocaleString()}</strong>
                  </div>
                </div>
                <div className="text-right keep-size">
                  <span className="text-body bold text-strong-2">{formatINR(price)}</span>
                  <span className="text-small text-muted">/{billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
                </div>
              </Button>
            )
          })}
        </div>
      </Form>
    </Modal>
  )
}
