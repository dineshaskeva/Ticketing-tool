import { Inbox } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function EmptyState({
  icon = <Inbox className="icon-xl" />,
  title = 'Nothing here yet',
  description = 'No matching records found.',
  action = null,
  className = '',
}) {
  return (
    <div
      className={cn(
        'empty-state-icon-card',
        className
      )}
    >
      <div className="row text-muted rounded-3 bg-surface-subtle mb-3 empty-state-icon-box">
        {icon}
      </div>
      <h3 className="card-title-soft">{title}</h3>
      {description && <p className="text-body text-muted mt-1 max-w-96">{description}</p>}
      {action && <div className="empty-state-action-block">{action}</div>}
    </div>
  )
}
