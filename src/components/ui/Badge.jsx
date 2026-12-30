import { cn } from '@/utils/helpers/cn'
import { PRIORITY_LABELS, STATUS_LABELS } from '@/services/ticketService'

const TONE_CLASSES = {
  slate: 'bg-slate-50 text-slate-700 ring-slate-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  purple: 'bg-purple-50 text-purple-700 ring-purple-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
  indigo: 'bg-brand-50 text-brand-700 ring-brand-200',
}

const DOT_CLASSES = {
  slate: 'bg-slate-500',
  blue: 'bg-blue-500',
  sky: 'bg-sky-500',
  amber: 'bg-amber-500',
  purple: 'bg-purple-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  indigo: 'bg-brand-600',
}

export function Badge({ children, tone = 'slate', dot = false, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset whitespace-nowrap',
        TONE_CLASSES[tone] || TONE_CLASSES.slate,
        className
      )}
    >
      {dot && (
        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', DOT_CLASSES[tone] || DOT_CLASSES.slate)} />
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
