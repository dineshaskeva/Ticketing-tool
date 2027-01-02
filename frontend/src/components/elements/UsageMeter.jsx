import { Progress } from 'antd'
import { DetailIcon } from '@/components/elements/DetailPanel'

/** Share of a limit that is used, in percent. Rounded down, so 100 means the limit is really reached. */
export const getUsagePercent = (used, limit) => Math.floor((used * 100) / Math.max(1, limit))

function getBarColor(percent) {
  if (percent >= 100) return 'var(--danger)'
  if (percent >= 50) return 'var(--warning)'
  return 'var(--primary)'
}

/** "Label, used / limit" with a bar below. The bar turns amber at 50% and red when full. */
function UsageBar({ label, used, limit }) {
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

/** One compact line for tables: icon, label, short bar and "used / limit". */
export function UsageLine({ icon, tone, label, used, limit }) {
  const percent = getUsagePercent(used, limit)
  return (
    <div className="usage-line">
      <DetailIcon icon={icon} tone={tone} />
      <span className="text-muted">{label}</span>
      <Progress
        // A small use still shows a little colour
        percent={used > 0 ? Math.min(100, Math.max(4, percent)) : 0}
        showInfo={false}
        size="small"
        strokeColor={getBarColor(percent)}
        aria-label={`${label}: ${used} of ${limit} used`}
      />
      <span className="text-muted tabular">
        <strong className="text-strong">{used.toLocaleString('en-IN')}</strong> / {limit.toLocaleString('en-IN')}
      </span>
    </div>
  )
}
