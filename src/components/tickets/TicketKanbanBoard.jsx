import { memo, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { ClipboardList, Plus, RotateCcw } from 'lucide-react'
import { TicketCard } from '@/components/tickets/TicketCard'
import { Button, RequirePermission, SearchInput, Select, Toggle } from '@/components/ui'
import {
  CATEGORIES,
  PRIORITIES,
  PRIORITY_LABELS,
  SOURCES,
  SOURCE_LABELS,
  STATUS_LABELS,
  TICKET_STATUSES,
} from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'

const COLUMNS = [
  { key: 'new', title: 'NEW', statuses: ['new'], dotClass: 'bg-rose-600' },
  { key: 'assigned', title: 'ASSIGNED', statuses: ['assigned'], dotClass: 'bg-slate-900' },
  { key: 'in_progress', title: 'IN PROGRESS', statuses: ['in_progress'], dotClass: 'bg-emerald-500' },
  {
    key: 'approval_jira',
    title: 'APPROVAL / JIRA',
    statuses: ['approval', 'jira_dev'],
    dotClass: 'bg-amber-500',
  },
  { key: 'resolved', title: 'RESOLVED', statuses: ['resolved'], dotClass: 'bg-brand-600' },
]

const KanbanColumn = memo(function KanbanColumn({ column, tickets, usersMap, onCardClick }) {
  const { isOver, setNodeRef } = useDroppable({ id: column.key })

  return (
    <div className="min-w-[270px] flex-1 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-col">
      {/* Column Header matching AskEva CRM reference */}
      <div className="flex items-center justify-between gap-2 px-1 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', column.dotClass)} />
          <span className="text-xs font-bold tracking-wider text-slate-900 uppercase truncate">
            {column.title}
          </span>
        </div>
        <span className="min-w-[28px] h-6 px-2 rounded-full bg-slate-950 text-white text-xs font-semibold inline-flex items-center justify-center tabular-nums">
          {tickets.length}
        </span>
      </div>

      {/* Dashed Inner Drop-zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 rounded-xl border border-dashed p-2.5 min-h-[420px] space-y-2.5 transition-colors',
          isOver
            ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-200'
            : 'border-slate-200 bg-[#FAFBF9]'
        )}
      >
        {tickets.length === 0 ? (
          <div className="h-full min-h-[380px] flex flex-col items-center justify-center text-slate-400 gap-2">
            <ClipboardList className="w-6 h-6 text-slate-300" />
            <span className="text-xs font-medium text-slate-400">No tickets</span>
          </div>
        ) : (
          tickets.map((t) => (
            <TicketCard
              key={t.id}
              ticket={t}
              assignee={t.assigneeId ? usersMap[t.assigneeId] : null}
              onClick={() => onCardClick?.(t.id)}
            />
          ))
        )}
      </div>
    </div>
  )
})

export function TicketKanbanBoard({ onSelectTicket, onCreateTicket }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const moveTicket = useTicketStore((s) => s.moveTicket)
  const users = useUserStore((s) => s.users)

  const [search, setSearch] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [myTicketsOnly, setMyTicketsOnly] = useState(false)
  const [activeDragTicket, setActiveDragTicket] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  )

  const isAgent = currentUser?.role === 'agent'

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const usersMap = useMemo(() => {
    const map = {}
    companyUsers.forEach((u) => {
      map[u.id] = u
    })
    return map
  }, [companyUsers])

  const staffOptions = useMemo(
    () => companyUsers.filter((u) => ['agent', 'tl', 'manager'].includes(u.role)),
    [companyUsers]
  )

  const visibleTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (t.status === 'closed') return false
      if (isAgent && t.assigneeId !== currentUser.id) return false
      if (!isAgent && myTicketsOnly && t.assigneeId !== currentUser?.id) return false
      if (!isAgent && assigneeFilter && t.assigneeId !== assigneeFilter) return false
      if (statusFilter && t.status !== statusFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false
      if (categoryFilter && t.category !== categoryFilter) return false
      if (sourceFilter && t.source !== sourceFilter) return false
      if (q && !t.id.toLowerCase().includes(q) && !t.title.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [
    tickets,
    currentUser,
    isAgent,
    myTicketsOnly,
    assigneeFilter,
    statusFilter,
    priorityFilter,
    categoryFilter,
    sourceFilter,
    search,
  ])

  const hasActiveFilters = Boolean(
    search ||
      assigneeFilter ||
      statusFilter ||
      priorityFilter ||
      categoryFilter ||
      sourceFilter ||
      myTicketsOnly
  )

  const resetFilters = () => {
    setSearch('')
    setAssigneeFilter('')
    setStatusFilter('')
    setPriorityFilter('')
    setCategoryFilter('')
    setSourceFilter('')
    setMyTicketsOnly(false)
  }

  const handleDragStart = (event) => {
    setActiveDragTicket(event.active.data.current?.ticket || null)
  }

  const handleDragEnd = (event) => {
    setActiveDragTicket(null)
    const { active, over } = event
    if (!over || !currentUser) return

    const ticket = active.data.current?.ticket
    if (!ticket) return
    const targetColumn = COLUMNS.find((c) => c.key === over.id)
    if (!targetColumn) return
    if (targetColumn.statuses.includes(ticket.status)) return

    const targetStatus =
      targetColumn.key === 'approval_jira' ? 'approval' : targetColumn.statuses[0]
    moveTicket(ticket.id, targetStatus, currentUser)
  }

  return (
    <div className="space-y-4">
      {/* CRM Style Filter Bar Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          {!isAgent && (
            <Select
              className="h-9 text-xs"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              placeholder="Assigned to"
              options={staffOptions.map((u) => ({ value: u.id, label: u.name }))}
            />
          )}
          <Select
            className="h-9 text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="Filter by status"
            options={TICKET_STATUSES.filter((s) => s !== 'closed').map((s) => ({
              value: s,
              label: STATUS_LABELS[s],
            }))}
          />
          <Select
            className="h-9 text-xs"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            placeholder="Priority"
            options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          />
          <Select
            className="h-9 text-xs"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="Category"
            options={CATEGORIES}
          />
          <Select
            className="h-9 text-xs"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            placeholder="Source"
            options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))}
          />
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search tickets..."
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className={cn(
                'inline-flex items-center gap-1.5 text-xs font-medium transition-colors',
                hasActiveFilters
                  ? 'text-brand-700 hover:text-brand-800 cursor-pointer'
                  : 'text-slate-400 cursor-default'
              )}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset filters</span>
            </button>
            {!isAgent && (
              <Toggle
                checked={myTicketsOnly}
                onChange={setMyTicketsOnly}
                label="My tickets"
              />
            )}
          </div>

          {onCreateTicket && (
            <RequirePermission permission="ticket.create">
              <Button size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={onCreateTicket}>
                Create Ticket
              </Button>
            </RequirePermission>
          )}
        </div>
      </div>

      {/* Count Line */}
      <div className="flex items-center justify-end px-1">
        <span className="text-xs font-medium text-slate-500">
          {visibleTickets.length} {visibleTickets.length === 1 ? 'ticket' : 'tickets'} shown
        </span>
      </div>

      {/* Horizontal CRM Kanban Board */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4 items-start">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.key}
              column={col}
              tickets={visibleTickets.filter((t) => col.statuses.includes(t.status))}
              usersMap={usersMap}
              onCardClick={onSelectTicket}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragTicket ? (
            <TicketCard
              ticket={activeDragTicket}
              assignee={activeDragTicket.assigneeId ? usersMap[activeDragTicket.assigneeId] : null}
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
