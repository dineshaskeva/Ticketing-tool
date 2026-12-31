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
      <div className="empty-state-icon-box">
        {icon}
      </div>
      <h3 className="card-title-soft">{title}</h3>
      {description && <p className="empty-state-description-text">{description}</p>}
      {action && <div className="empty-state-action-block">{action}</div>}
    </div>
  )
}
