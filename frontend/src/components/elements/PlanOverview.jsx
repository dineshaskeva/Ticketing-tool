import { Check, Tag, X } from 'lucide-react'
import { getPlanIntegrations, getPlanSavePercent } from '@/utils/entities/planUtils'
import { getModuleGroups } from '@/utils/entities/subscriptionUtils'
import { formatINR } from '@/utils/helpers/formatters'

const MODULE_GROUPS = getModuleGroups()
const INTEGRATIONS = getPlanIntegrations()
const LIMITS = [
  { key: 'maxAgents', label: 'Agents' },
  { key: 'maxDepartments', label: 'Depts' },
  { key: 'maxQueues', label: 'Queues' },
  { key: 'maxTicketsPerMonth', label: 'Tickets / mo' },
  { key: 'maxMessagesPerMonth', label: 'Messages / mo' },
]

/** The five limits of a plan as small number tiles. */
export function PlanLimits({ plan }) {
  return (
    <dl className="plan-limits">
      {LIMITS.map(({ key, label }) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{Number(plan[key] || 0).toLocaleString('en-IN')}</dd>
        </div>
      ))}
    </dl>
  )
}

function FeatureGroup({ title, features }) {
  const count = features.filter((f) => f.included).length
  return (
    <section className="plan-feature-group">
      <div>
        <h3 className="plan-feature-title">{title}</h3>
        <span className="text-small text-muted">{count} of {features.length} included</span>
      </div>
      <ul className="plan-feature-list">
        {features.map(({ name, included }) => {
          const Icon = included ? Check : X
          return (
            <li key={name} className={included ? 'plan-feature' : 'plan-feature plan-feature-off'}>
              <Icon className="icon-xs" role="img" aria-label={included ? 'Included:' : 'Not included:'} />
              {name}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** Price and features of a plan, with the ones it leaves out greyed. Needs a `plan-tone-…` class around it. */
export function PlanOverview({ plan, showLimits = false }) {
  const modules = plan.enabledModules || []
  const integrations = plan.enabledIntegrations || []
  const savePercent = getPlanSavePercent(plan)

  return (
    <div className="stack-md">
      <div className="row between wrap gap-3 plan-features-price">
        <div>
          <strong className="plan-price">{formatINR(plan.monthlyPrice || 0)}</strong>
          <span className="text-small text-muted"> / month</span>
        </div>
        <div className="row wrap gap-2 text-small text-muted">
          <span>
            or <strong className="text-strong">{formatINR(plan.annualPrice || 0)}</strong> / year
          </span>
          {savePercent > 0 && (
            <span className="plan-save-tag">
              <Tag className="icon-xs" aria-hidden="true" />
              Save {savePercent}%
            </span>
          )}
        </div>
      </div>
      {showLimits && <PlanLimits plan={plan} />}
      <div>
        {MODULE_GROUPS.map((group) => (
          <FeatureGroup
            key={group.title}
            title={group.title}
            features={group.items.map((name) => ({ name, included: modules.includes(name) }))}
          />
        ))}
        <FeatureGroup
          title="Integrations"
          features={INTEGRATIONS.map(({ id, name }) => ({ name, included: integrations.includes(id) }))}
        />
      </div>
    </div>
  )
}
