import { memo } from 'react'
import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Globe, Eye, Flame, Mail, MessageCircle, Phone, RotateCcw, Terminal } from 'lucide-react'
import { Avatar, Badge, PriorityBadge, SLARing, StatusBadge } from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { Button } from '@/components/elements/Button'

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
        'ticket-card-escalated-card hover-group',
        'ticket-card-escalated-block',
        ticket.escalated && 'ticket-card-escalated-card-escalated',
        isDragging && 'ticket-card-escalated-card-dragging',
        isOverlay && 'ticket-card-escalated-card-overlay'
      )}
    >
      <div className="row between gap-2">
        <div className="row gap-1-5 can-shrink">
          <span className="text-small text-primary text-semibold code-text">
            {ticket.id}
          </span>
          <PriorityBadge priority={ticket.priority} />
          {ticket.escalated && (
            <Badge tone="rose" className="ticket-card-escalated-badge">
              <Flame className="size-2-5 inline ticket-card-flame-icon" />
              Escalated
            </Badge>
          )}
        </div>
        <div className="row keep-size gap-1">
          {!isOverlay && onPeek && (
            <Button
              variant="plain"
              onClick={(e) => {
                e.stopPropagation()
                onPeek(ticket)
              }}
              aria-label={`Quick peek ${ticket.id}`}
              title="Ticket Peek (P)"
              className="ticket-card-button"
            >
              <Eye className="icon-sm" />
            </Button>
          )}
          <SourceIcon className="icon-sm-faint" title={ticket.source} />
          <SLARing ticket={ticket} size="sm" />
        </div>
      </div>

      <h4 className="ticket-card-title-subheading">
        {ticket.title}
      </h4>

      {(ticket.status === 'approval' ||
        ticket.status === 'jira_dev' ||
        ticket.jiraKey ||
        developerName ||
        (ticket.reopenCount || 0) > 0) && (
        <div className="wrap-row-sm">
          {(ticket.status === 'approval' || ticket.status === 'jira_dev') && (
            <StatusBadge status={ticket.status} />
          )}
          {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
          {developerName && (
            <Badge tone="indigo" className="ticket-card-developer-name-badge">
              <Terminal className="size-2-5 mr-1 inline" />
              {developerName}
            </Badge>
          )}
          {(ticket.reopenCount || 0) > 0 && (
            <Badge tone="amber" className="ticket-card-developer-name-badge">
              <RotateCcw className="size-2-5 inline ticket-card-flame-icon" />
              ×{ticket.reopenCount}
            </Badge>
          )}
        </div>
      )}

      <div className="row between gap-2-pt-1">
        <div className="wrap can-shrink flex gap-1">
          {(ticket.tags || []).slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="ellipsis text-10px medium text-secondary p-0-5x1-5 ticket-card-tag-label"
            >
              #{tag}
            </span>
          ))}
        </div>
        {assignee ? (
          <Avatar name={assignee.name} size="xs" />
        ) : (
          <span className="text-tiny-faint italic">Unassigned</span>
        )}
      </div>
    </div>
  )
})
