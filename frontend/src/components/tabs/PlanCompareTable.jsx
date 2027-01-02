import { Building2, Check, Headphones, ListOrdered, MessageSquare, Minus, Ticket } from 'lucide-react'
import { Badge, Button, PlanBadge, Table } from '@/components/elements'
import { getPlanStyle } from '@/utils/entities/planStyle'
import { getPlanSavePercent } from '@/utils/entities/planUtils'
import { getCompareModules } from '@/utils/entities/subscriptionUtils'
import { cn } from '@/utils/helpers/cn'
import { formatINR } from '@/utils/helpers/formatters'

const ROWS = [
  { label: 'Limits', isGroup: true },
  { label: 'Support Agents', icon: Headphones, limit: 'maxAgents' },
  { label: 'Departments', icon: Building2, limit: 'maxDepartments' },
  { label: 'Queues', icon: ListOrdered, limit: 'maxQueues' },
  { label: 'Tickets / Month', icon: Ticket, limit: 'maxTicketsPerMonth' },
  { label: 'Messages / Month', icon: MessageSquare, limit: 'maxMessagesPerMonth' },
  { label: 'Features', isGroup: true },
  ...getCompareModules().map((module) => ({ label: module, module })),
]

function PlanHead({ plan, isCurrent, onRequest }) {
  const savePercent = getPlanSavePercent(plan)
  return (
    <div className="compare-plan">
      <PlanBadge name={plan.name} />
      <div>
        <strong className="plan-price">{formatINR(plan.monthlyPrice)}</strong>
        <span className="text-small text-muted"> / month</span>
      </div>
      <div className="text-small text-muted">
        or {formatINR(plan.annualPrice)} / year
        {savePercent > 0 && <strong className="compare-save"> · Save {savePercent}%</strong>}
      </div>
      {isCurrent ? (
        <Badge tone="emerald" dot className="compare-current">Your Plan</Badge>
      ) : (
        <Button size="sm" className="full-width" disabled={plan.status === 'inactive'} onClick={() => onRequest(plan)}>
          Request {plan.name}
        </Button>
      )}
    </div>
  )
}

function PlanValue({ plan, row }) {
  if (row.limit) return <strong className="text-strong">{(plan[row.limit] ?? 0).toLocaleString('en-IN')}</strong>
  const isIncluded = plan.enabledModules?.includes(row.module)
  const Icon = isIncluded ? Check : Minus
  return (
    <span
      className={cn('compare-mark', isIncluded && 'compare-mark-on')}
      role="img"
      aria-label={isIncluded ? 'Included' : 'Not included'}
    >
      <Icon className="icon-sm" aria-hidden="true" />
    </span>
  )
}

/** Plans side by side: price and request button on top, then limits and features. */
export function PlanCompareTable({ plans, currentPlanId, onRequest }) {
  return (
    <div className="table-card">
      <div className="table-scroll">
        <Table
          rowKey="label"
          data={ROWS}
          className="text-small compare-table"
          rowClassName={(row) => (row.isGroup ? 'compare-group' : '')}
          columns={[
            {
              key: 'label',
              label: (
                <>
                  <div className="detail-name">Compare Plans</div>
                  <p className="text-small text-muted mt-0-5">Prices are before GST</p>
                </>
              ),
              headerClassName: 'compare-label',
              className: 'compare-label',
              cellProps: (row) => ({ colSpan: row.isGroup ? plans.length + 1 : 1 }),
              render: ({ label, icon: Icon }) => (
                <span className="inline-row gap-2">
                  {Icon && <Icon className="icon-md text-muted" aria-hidden="true" />}
                  {label}
                </span>
              ),
            },
            ...plans.map((plan) => {
              const isCurrent = plan.id === currentPlanId
              const className = cn('compare-cell', `plan-tone-${getPlanStyle(plan.name).color}`, isCurrent && 'compare-cell-current')
              return {
                key: plan.id,
                label: <PlanHead plan={plan} isCurrent={isCurrent} onRequest={onRequest} />,
                headerClassName: className,
                className,
                cellProps: (row) => ({ colSpan: row.isGroup ? 0 : 1 }),
                render: (row) => !row.isGroup && <PlanValue plan={plan} row={row} />,
              }
            }),
          ]}
        />
      </div>
    </div>
  )
}
