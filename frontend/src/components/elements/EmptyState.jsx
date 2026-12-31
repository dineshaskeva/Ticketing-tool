import { Empty } from 'antd'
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
    <Empty
      className={cn('empty-state-icon-card', className)}
      classNames={{ image: 'empty-state-image' }}
      image={<div className="row text-muted rounded-3 bg-surface-subtle empty-state-icon-box">{icon}</div>}
      description={
        <>
          <h3 className="card-title-soft">{title}</h3>
          {description && <p className="text-body text-muted mt-1 max-w-96">{description}</p>}
        </>
      }
    >
      {action}
    </Empty>
  )
}
