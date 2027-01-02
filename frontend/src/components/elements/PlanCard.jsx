import { ArrowRight, Tag } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { PlanBadge } from '@/components/elements/PlanBadge'
import { PlanLimits } from '@/components/elements/PlanOverview'
import { getPlanStyle } from '@/utils/entities/planStyle'
import { getPlanSavePercent } from '@/utils/entities/planUtils'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { formatINR } from '@/utils/helpers/formatters'

const ALL_MODULES = getDefaultTicketingModules()

/**
 * Card of one plan: price, limits and number of features. A click anywhere calls `onOpen`.
 * `badge` sits next to the name, `children` above the features, `actions` at the bottom.
 */
export function PlanCard({ plan, badge, children, actions, onOpen }) {
  const featureCount = ALL_MODULES.filter((mod) => plan.enabledModules?.includes(mod)).length
  const savePercent = getPlanSavePercent(plan)

  return (
    <article className={`plan-card plan-tone-${getPlanStyle(plan.name).color}`}>
      <div className="plan-card-header">
        <div className="row between gap-2">
          <h2><PlanBadge name={plan.name} /></h2>
          {badge}
        </div>
        <p className="plan-tagline" title={plan.tagline}>{plan.tagline}</p>
        <div className="row between gap-2">
          <div className="nowrap">
            <strong className="plan-price">{formatINR(plan.monthlyPrice)}</strong>
            <span className="text-small text-muted"> / mo</span>
          </div>
          {savePercent > 0 && (
            <span className="plan-save-tag">
              <Tag className="icon-xs" aria-hidden="true" />
              Save {savePercent}%
            </span>
          )}
        </div>
        <div className="text-small text-muted">
          or <strong className="text-strong">{formatINR(plan.annualPrice)}</strong> / year
        </div>
      </div>

      <div className="plan-card-body">
        <PlanLimits plan={plan} />
        {children}
        {/* This button covers the whole card, so a click anywhere opens the features */}
        <Button variant="plain" className="plan-card-open" aria-label={`View ${plan.name} features`} onClick={onOpen}>
          {featureCount} of {ALL_MODULES.length} features
          <ArrowRight className="icon-sm" aria-hidden="true" />
        </Button>
      </div>

      <div className="plan-card-actions">{actions}</div>
    </article>
  )
}
