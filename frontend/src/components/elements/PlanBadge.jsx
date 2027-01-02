import { Badge } from '@/components/elements/Badge'
import { getPlanStyle } from '@/utils/entities/planStyle'

/** Plan name tag. Each plan has its own dark colour and icon. `size`: md or lg. */
export function PlanBadge({ name = 'Trial', size = 'md' }) {
  const { color, icon: Icon } = getPlanStyle(name)
  return (
    <Badge className={`plan-badge plan-badge-${size} plan-tone-${color}`}>
      <Icon className={size === 'lg' ? 'icon-sm' : 'icon-xs'} aria-hidden="true" />
      {name}
    </Badge>
  )
}
