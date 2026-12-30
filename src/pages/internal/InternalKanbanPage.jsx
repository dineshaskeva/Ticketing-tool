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
        'bg-white rounded-xl border border-slate-200 p-3 shadow-sm space-y-2 select-none cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-40',
        isOverlay && 'shadow-xl ring-2 ring-brand-500'
      )}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-brand-700">{ticket.id}</span>
        <Badge tone={ticket.priority === 'Critical' ? 'rose' : ticket.priority === 'High' ? 'amber' : 'sky'}>
          {ticket.priority}
        </Badge>
      </div>
      <div className="text-xs font-semibold text-slate-900 line-clamp-2">{ticket.subject}</div>
      <div className="text-[11px] text-slate-500 flex justify-between">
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
        'rounded-xl bg-slate-100/80 border border-slate-200 min-h-[420px] flex flex-col p-2.5 space-y-2',
        isOver && 'ring-2 ring-brand-500 bg-emerald-50/40'
      )}
    >
      <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-200/80">
        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">{status}</span>
        <Badge tone="slate">{tickets.length}</Badge>
      </div>
      <div className="space-y-2 flex-1">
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
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Internal Support Kanban</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Drag and drop tickets across workflow stages (New &rarr; To Do &rarr; In Progress &rarr; On Hold &rarr; Resolved &rarr; Closed)
        </p>
      </div>

      <DndContext
        sensors={sensors}
        onDragStart={(e) => setDraggingId(e.active.id)}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-3">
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
