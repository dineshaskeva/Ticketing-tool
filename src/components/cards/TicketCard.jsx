import { memo } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Globe, Eye, Flame, Mail, MessageCircle, Phone, RotateCcw, Terminal } from 'lucide-react'
import { Avatar, Badge, PriorityBadge, SLARing, StatusBadge } from '@/components/ui'
import { cn } from '@/utils/helpers/cn'

const SOURCE_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

export const TicketCard = memo(function TicketCard({
  ticket,
  assignee,
  developerName,
  onClick,
  onPeek,
  isOverlay = false,
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    disabled: isOverlay,
  })

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined

  const SourceIcon = SOURCE_ICON[ticket.source] || Globe

  const handleKeyDown = (e) => {
    if (e.key.toLowerCase() === 'p' && onPeek) {
      e.preventDefault()
      e.stopPropagation()
      onPeek(ticket)
    }
  }

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay ? {} : attributes)}
      tabIndex={isOverlay ? undefined : 0}
      onKeyDown={isOverlay ? undefined : handleKeyDown}
      onClick={() => onClick?.(ticket)}
      className={cn(
        'group bg-white rounded-xl border border-slate-200 p-3.5 shadow-sm space-y-2.5 select-none transition-shadow cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-brand-500',
        'hover:border-brand-300 hover:shadow',
        ticket.escalated && 'border-rose-300 bg-rose-50/20',
        isDragging && 'opacity-40',
        isOverlay && 'shadow-xl ring-2 ring-brand-500 rotate-[1.5deg] cursor-grabbing'
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono text-xs font-semibold text-brand-600">
            {ticket.id}
          </span>
          <PriorityBadge priority={ticket.priority} />
          {ticket.escalated && (
            <Badge tone="rose" className="px-1.5 py-0 text-[10px]">
              <Flame className="w-2.5 h-2.5 mr-0.5 inline" />
              Escalated
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {!isOverlay && onPeek && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onPeek(ticket)
              }}
              aria-label={`Quick peek ${ticket.id}`}
              title="Ticket Peek (P)"
              className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded hover:bg-brand-50 text-slate-400 hover:text-brand-700 transition-opacity"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          )}
          <SourceIcon className="w-3.5 h-3.5 text-slate-400" title={ticket.source} />
          <SLARing ticket={ticket} size="sm" />
        </div>
      </div>

      <h4 className="text-sm font-medium text-slate-900 line-clamp-2 leading-snug group-hover:text-brand-700">
        {ticket.title}
      </h4>

      {(ticket.status === 'approval' ||
        ticket.status === 'jira_dev' ||
        ticket.jiraKey ||
        developerName ||
        (ticket.reopenCount || 0) > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {(ticket.status === 'approval' || ticket.status === 'jira_dev') && (
            <StatusBadge status={ticket.status} />
          )}
          {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
          {developerName && (
            <Badge tone="indigo" className="text-[10px]">
              <Terminal className="w-2.5 h-2.5 mr-1 inline" />
              {developerName}
            </Badge>
          )}
          {(ticket.reopenCount || 0) > 0 && (
            <Badge tone="amber" className="text-[10px]">
              <RotateCcw className="w-2.5 h-2.5 mr-0.5 inline" />
              ×{ticket.reopenCount}
            </Badge>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap gap-1 min-w-0">
          {(ticket.tags || []).slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium truncate max-w-[84px]"
            >
              #{tag}
            </span>
          ))}
        </div>
        {assignee ? (
          <Avatar name={assignee.name} size="xs" />
        ) : (
          <span className="text-[11px] text-slate-400 italic">Unassigned</span>
        )}
      </div>
    </div>
  )
})
