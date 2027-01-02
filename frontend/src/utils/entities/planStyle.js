import { Clock, Crown, Package, Rocket, TrendingUp } from 'lucide-react'

const PLANS = {
  trial: { color: 'sky', icon: Clock },
  starter: { color: 'green', icon: Rocket },
  growth: { color: 'purple', icon: TrendingUp },
  enterprise: { color: 'amber', icon: Crown },
}

// Plans added later get one of these, always the same one for the same name
const OTHER_COLORS = ['rose', 'blue', 'slate']

/** Icon and colour name of a plan. The class `plan-tone-<color>` sets --plan to that colour. */
export function getPlanStyle(name) {
  const key = name.trim().toLowerCase()
  const sum = [...key].reduce((total, char) => total + char.charCodeAt(0), 0)
  return PLANS[key] || { color: OTHER_COLORS[sum % OTHER_COLORS.length], icon: Package }
}
