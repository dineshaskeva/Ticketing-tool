import { cn } from '@/utils/helpers/cn'
import { PRIORITY_LABELS, STATUS_LABELS } from '@/services/ticketService'

const TONE_CLASSES = {
  slate: 'badge-tone-slate',
  blue: 'badge-tone-blue',
  sky: 'badge-tone-sky',
  amber: 'badge-tone-amber',
  purple: 'badge-tone-purple',
  emerald: 'badge-tone-emerald',
  rose: 'badge-tone-rose',
  indigo: 'badge-tone-indigo',
}

const DOT_CLASSES = {
  slate: 'badge-dot-slate',
  blue: 'badge-dot-blue',
  sky: 'bar-sky',
  amber: 'bar-warning',
  purple: 'badge-dot-purple',
  emerald: 'bar-success',
  rose: 'bar-danger',
  indigo: 'bar-primary',
}

export function Badge({ children, tone = 'slate', dot = false, className = '' }) {
  return (
    <span
      className={cn(
        'badge-label',
        TONE_CLASSES[tone] || TONE_CLASSES.slate,
        className
      )}
    >
      {dot && (
        <span className={cn('badge-label-2', DOT_CLASSES[tone] || DOT_CLASSES.slate)} />
      )}
      {children}
    </span>
  )
}

const STATUS_TONE = {
  new: 'blue',
  assigned: 'sky',
  in_progress: 'amber',
  on_hold: 'slate',
  approval: 'purple',
  jira_dev: 'purple',
  resolved: 'indigo',
  closed: 'emerald',
  cancelled: 'rose',
}

export function StatusBadge({ status, className = '' }) {
  const tone = STATUS_TONE[status] || 'slate'
  const label = STATUS_LABELS[status] || status
  return (
    <Badge tone={tone} dot className={className}>
      {label}
    </Badge>
  )
}

const PRIORITY_TONE = {
  critical: 'rose',
  high: 'rose',
  medium: 'amber',
  low: 'slate',
}

export function PriorityBadge({ priority, className = '' }) {
  const tone = PRIORITY_TONE[priority] || 'slate'
  const label = PRIORITY_LABELS[priority] || priority
  return (
    <Badge tone={tone} className={className}>
      {label}
    </Badge>
  )
}
