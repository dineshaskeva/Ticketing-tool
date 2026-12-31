import { Clock, Crown, Package, Rocket, TrendingUp } from 'lucide-react'
import { Badge } from '@/components/elements/Badge'

const PLANS = {
  trial: { color: 'sky', icon: Clock },
  starter: { color: 'green', icon: Rocket },
  growth: { color: 'purple', icon: TrendingUp },
  enterprise: { color: 'amber', icon: Crown },
}

// Plans added later get one of these, always the same one for the same name
const OTHER_COLORS = ['rose', 'blue', 'slate']

function getPlanStyle(name) {
  const key = name.trim().toLowerCase()
  const sum = [...key].reduce((total, char) => total + char.charCodeAt(0), 0)
  return PLANS[key] || { color: OTHER_COLORS[sum % OTHER_COLORS.length], icon: Package }
}

/** Plan name tag. Each plan has its own dark colour and icon. */
export function PlanBadge({ name = 'Trial' }) {
  const { color, icon: Icon } = getPlanStyle(name)
  return (
    <Badge className={`plan-badge plan-badge-${color}`}>
      <Icon className="icon-xs" aria-hidden="true" />
      {name}
    </Badge>
  )
}
