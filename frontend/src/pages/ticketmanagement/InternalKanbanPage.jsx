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
import { Badge } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { transitionTicket } from '@/redux/slices/internalSupportSlice'
import { getInternalStatuses } from '@/utils/entities/internalSupportUtils'
import { cn } from '@/utils/helpers/cn'

const INTERNAL_STATUSES = getInternalStatuses()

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
      <div className="row text-11px between gap-2">
        <span className="text-semibold text-primary-dark">{ticket.id}</span>
        <Badge tone={ticket.priority === 'Critical' ? 'rose' : ticket.priority === 'High' ? 'amber' : 'sky'}>
          {ticket.priority}
        </Badge>
      </div>
      <div className="text-small overflow-hidden text-semibold text-strong-2 text-small-semibold-strong-clipped-2">{ticket.subject}</div>
      <div className="text-11px text-muted between flex">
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
      <div className="row between pb-1 pl-1-pr-1 internal-kanban-status-bar">
        <span className="text-small bold caps text-title">{status}</span>
        <Badge tone="slate">{tickets.length}</Badge>
      </div>
      <div className="stack-xs fill-space">
        {tickets.map((tk) => {
          const assignee = users.find((u) => u.id === tk.assigneeId)
          return <KanbanCard key={tk.id} ticket={tk} assigneeName={assignee?.name} />
        })}
      </div>
    </div>
  )
}

export default function InternalKanbanPage() {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const users = useSelector((s) => s.users.users)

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
      dispatch(transitionTicket(ticket.id, targetStatus, currentUser))
    }
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Internal Support Kanban</h1>
        <p className="text-body text-muted mt-0-5">
          Drag and drop tickets across workflow stages (New &rarr; To Do &rarr; In Progress &rarr; On Hold &rarr; Resolved &rarr; Closed)
        </p>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setDraggingId(e.active.id)}
        onDragEnd={handleDragEnd}
      >
        <div className="grid-1 gap-3 internal-kanban-grid">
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
