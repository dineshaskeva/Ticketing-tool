import { Progress } from 'antd'
import { DetailIcon } from '@/components/elements/DetailPanel'

/** Share of a limit that is used, in percent. It can be above 100. */
export const getUsagePercent = (used, limit) => Math.round((used / Math.max(1, limit)) * 100)

function getBarColor(percent) {
  if (percent >= 100) return 'var(--danger)'
  if (percent >= 80) return 'var(--warning)'
  return 'var(--primary)'
}

/** "Label, used / limit" with a bar below. The bar turns amber at 80% and red when full. */
export function UsageBar({ label, used, limit }) {
  const percent = getUsagePercent(used, limit)
  return (
    <div className="full-width can-shrink">
      <div className="row between gap-2">
        <span className="text-small text-muted">{label}</span>
        <strong className="text-small text-strong tabular nowrap">
          {used.toLocaleString('en-IN')} / {limit.toLocaleString('en-IN')}
        </strong>
      </div>
      <Progress
        percent={Math.min(100, percent)}
        showInfo={false}
        size="small"
        strokeColor={getBarColor(percent)}
        aria-label={`${label}: ${used} of ${limit} used`}
      />
    </div>
  )
}

/** A UsageBar in a tile with a coloured icon, for the view pages. */
export function UsageMeter({ icon, tone, ...bar }) {
  return (
    <div className="detail-tile">
      <DetailIcon icon={icon} tone={tone} />
      <UsageBar {...bar} />
    </div>
  )
}
