import { Tag } from 'antd'
import { cn } from '@/utils/helpers/cn'
import { getIntegrationSubtitle, getIntegrationTags } from '@/utils/entities/integrationUtils'
import { Badge } from './Badge'
import { IntegrationIcon } from './IntegrationIcon'

/** One integration. `status` is { label, tone }, `control` sits top right and `actions` in the bottom bar. */
export function IntegrationCard({ item, status, control, actions, locked = false }) {
  return (
    <article className={cn('integration-card', locked && 'integration-card-locked')} aria-label={item.name}>
      <div className="integration-card-head">
        <IntegrationIcon id={item.id} />
        <div className="can-shrink integration-card-title">
          <h2 className="card-title-soft">{item.name}</h2>
          <div className="text-small text-muted">{getIntegrationSubtitle(item)}</div>
        </div>
        {control}
      </div>
      <p className="integration-card-text">{item.purpose}</p>
      <div className="integration-card-tags">
        {getIntegrationTags(item).map((tag) => <Tag key={tag} className="integration-card-tag">{tag}</Tag>)}
      </div>
      <div className="integration-card-foot">
        <Badge tone={status.tone} dot>{status.label}</Badge>
        <div className="row gap-2">{actions}</div>
      </div>
    </article>
  )
}
