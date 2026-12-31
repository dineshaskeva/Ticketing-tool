import { Button, Modal, Table } from '@/components/elements'
import { Rocket } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'
import { formatINR } from '@/utils/helpers/formatters'
import { getCompareModules } from '@/utils/entities/subscriptionUtils'

const COMPARE_MODULES = getCompareModules()

export function ComparePlanModal({
  tenant,
  currentPlan,
  trial,
  entitlement,
  comparePlan,
  setComparePlan,
  compareCycle,
  setCompareCycle,
  maxAgents,
  maxTickets,
  maxDepartments,
  maxQueues,
  maxMessages,
  proceedToRequestPlan,
}) {
  return (
    <Modal
      open={Boolean(comparePlan)}
      onClose={() => setComparePlan(null)}
      title={
        <span className="inline-row-wide">
          <Rocket className="icon-md text-28a735" />
          <span>
            {comparePlan && comparePlan.monthlyPrice < (currentPlan?.monthlyPrice || 0) && !trial.isTrial
              ? 'Downgrade Plan'
              : 'Upgrade Plan'}
            : {trial.isTrial ? '14-Day Trial' : currentPlan?.name || tenant.plan} &rarr;{' '}
            {comparePlan?.name}
          </span>
        </span>
      }
      size="lg"
    >
      {comparePlan && (
        <div className="stack-md">
          <div>
            <div className="text-small text-semibold text-body-2 mb-2">Billing Cycle</div>
            <div className="half-grid-tight">
              <Button
                variant="plain"
                onClick={() => setCompareCycle('Monthly')}
                className={cn(
                  'text-small text-semibold clickable rounded-3 smooth subscription-compare-cycle-button',
                  compareCycle === 'Monthly'
                    ? 'text-28a735 border-28a735 subscription-compare-cycle-button-monthly'
                    : 'border-border bg-surface-body'
                )}
              >
                Monthly ({formatINR(comparePlan.monthlyPrice)}/mo)
              </Button>
              <Button
                variant="plain"
                onClick={() => setCompareCycle('Annual')}
                className={cn(
                  'text-small text-semibold clickable rounded-3 smooth subscription-compare-cycle-button',
                  compareCycle === 'Annual'
                    ? 'text-28a735 border-28a735 subscription-compare-cycle-button-monthly'
                    : 'border-border bg-surface-body'
                )}
              >
                Annual ({formatINR(comparePlan.annualPrice)}/yr — Save ~16%)
              </Button>
            </div>
          </div>

          <div className="rounded-3-border overflow-hidden">
            <Table
              columns={[
                {
                  key: 'label',
                  label: 'Entitlement / Limit',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'medium p-2-5x4 text-title',
                },
                {
                  key: 'current',
                  label: `Current (${trial.isTrial ? 'Trial' : currentPlan?.name})`,
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'text-muted p-2-5x4',
                },
                {
                  key: 'next',
                  label: `New (${comparePlan.name})`,
                  headerClassName: 'text-28a735 text-semibold p-2-5x4',
                  className: (row) => cn('text-semibold p-2-5x4', row.nextClassName || 'text-strong-2'),
                },
              ]}
              data={[
                { label: 'Support Agents', current: maxAgents, next: comparePlan.maxAgents },
                { label: 'Monthly Tickets', current: maxTickets, next: comparePlan.maxTicketsPerMonth },
                {
                  label: 'Departments & Queues',
                  current: `${maxDepartments} / ${maxQueues}`,
                  next: `${comparePlan.maxDepartments} / ${comparePlan.maxQueues}`,
                },
                { label: 'Messages / mo', current: maxMessages, next: comparePlan.maxMessagesPerMonth },
                ...COMPARE_MODULES.map((mod) => {
                  const hasNext = (comparePlan.enabledModules || []).includes(mod)
                  return {
                    label: mod,
                    current: (entitlement.enabledModules || []).includes(mod) ? 'Enabled' : 'Disabled',
                    next: hasNext ? 'Enabled' : 'Disabled',
                    nextClassName: hasNext ? 'text-28a735' : 'text-faint',
                  }
                }),
              ]}
              rowKey="label"
              headerRowClassName="border-bottom text-body-2 subscription-entitlement-limit-table-row"
              className="text-small"
            />
          </div>

          <div className="row text-small between rounded-3 data-cell-compact subscription-name-panel-2">
            <span className="text-semibold-title">
              {comparePlan.name} ({compareCycle}) price
            </span>
            <span className="text-large text-28a735 bold">
              {formatINR(
                compareCycle === 'Annual' ? comparePlan.annualPrice : comparePlan.monthlyPrice
              )}
            </span>
          </div>

          <div className="justify-end flex-gap-2 pt-2-border-top-light">
            <Button variant="secondary" type="button" onClick={() => setComparePlan(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="button" onClick={proceedToRequestPlan}>
              Request Plan
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
