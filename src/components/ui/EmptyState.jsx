import { Inbox } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function EmptyState({
  icon = <Inbox className="w-6 h-6" />,
  title = 'Nothing here yet',
  description = 'No matching records found.',
  action = null,
  className = '',
}) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200 p-10 text-center flex flex-col items-center justify-center',
        className
      )}
    >
      <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
