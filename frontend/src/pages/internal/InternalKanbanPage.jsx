import { useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { Badge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { INTERNAL_STATUSES, useInternalSupportStore } from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'

function KanbanCard({ ticket, assigneeName, isOverlay = false }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticket },
    disabled: isOverlay,
  })
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={style}
      {...(isOverlay ? {} : listeners)}
      {...(isOverlay ? {} : attributes)}
      className={cn(
        'internal-kanban-id-card',
        isDragging && 'internal-kanban-id-card-dragging',
        isOverlay && 'internal-kanban-id-card-overlay'
      )}
    >
      <div className="internal-kanban-id-bar">
        <span className="text-semibold-primary-dark">{ticket.id}</span>
        <Badge tone={ticket.priority === 'Critical' ? 'rose' : ticket.priority === 'High' ? 'amber' : 'sky'}>
          {ticket.priority}
        </Badge>
      </div>
      <div className="text-small-semibold-strong-clipped-2">{ticket.subject}</div>
      <div className="internal-kanban-source-bar">
        <span>{ticket.source}</span>
        <span>{assigneeName || 'Unassigned'}</span>
      </div>
    </div>
  )
}

function KanbanCol({ status, tickets, users }) {
  const { isOver, setNodeRef } = useDroppable({ id: status })
  return (
    <div
      ref={setNodeRef}
      className={cn(
        'internal-kanban-status-panel',
        isOver && 'internal-kanban-status-panel-over'
      )}
    >
      <div className="internal-kanban-status-bar">
        <span className="internal-kanban-status-label">{status}</span>
        <Badge tone="slate">{tickets.length}</Badge>
      </div>
      <div className="internal-kanban-stack">
        {tickets.map((tk) => {
          const assignee = users.find((u) => u.id === tk.assigneeId)
          return <KanbanCard key={tk.id} ticket={tk} assigneeName={assignee?.name} />
        })}
      </div>
    </div>
  )
}

export default function InternalKanbanPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const transitionTicket = useInternalSupportStore((s) => s.transitionTicket)
  const users = useUserStore((s) => s.users)

  const [draggingId, setDraggingId] = useState(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const scopedTickets = useMemo(() => {
    if (currentUser?.role === 'INTERNAL_SUPPORT_MANAGER') return tickets
    return tickets.filter((t) => t.assigneeId === currentUser?.id)
  }, [tickets, currentUser])

  const draggingTicket = scopedTickets.find((t) => t.id === draggingId) || null

  const handleDragEnd = (event) => {
    setDraggingId(null)
    const { active, over } = event
    if (!over) return
    const targetStatus = over.id
    const ticket = scopedTickets.find((t) => t.id === active.id)
    if (ticket && ticket.status !== targetStatus) {
      transitionTicket(ticket.id, targetStatus, currentUser)
    }
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Internal Support Kanban</h1>
        <p className="page-subtitle">
          Drag and drop tickets across workflow stages (New &rarr; To Do &rarr; In Progress &rarr; On Hold &rarr; Resolved &rarr; Closed)
        </p>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setDraggingId(e.active.id)}
        onDragEnd={handleDragEnd}
      >
        <div className="internal-kanban-grid">
          {INTERNAL_STATUSES.map((status) => (
            <KanbanCol
              key={status}
              status={status}
              tickets={scopedTickets.filter((t) => t.status === status)}
              users={users}
            />
          ))}
        </div>
        <DragOverlay>
          {draggingTicket ? <KanbanCard ticket={draggingTicket} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
