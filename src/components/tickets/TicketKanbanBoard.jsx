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
import {
  Badge,
  Button,
  Input,
  Modal,
  PriorityBadge,
  RequirePermission,
  SearchInput,
  Select,
  SLARing,
  StatusBadge,
  Textarea,
  Toggle,
} from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import {
  canTransition,
  getTransitionError,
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
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatRelativeTime } from '@/utils/formatters'

const COLUMNS = [
  { key: 'new', title: 'NEW', statuses: ['new'], dotClass: 'bg-rose-600' },
  { key: 'assigned', title: 'TO DO', statuses: ['assigned'], dotClass: 'bg-slate-900' },
  { key: 'in_progress', title: 'IN PROGRESS', statuses: ['in_progress'], dotClass: 'bg-emerald-500' },
  { key: 'on_hold', title: 'ON HOLD', statuses: ['on_hold'], dotClass: 'bg-amber-500' },
  {
    key: 'with_developer',
    title: 'WITH DEVELOPER',
    statuses: ['approval', 'jira_dev'],
    dotClass: 'bg-purple-600',
  },
  { key: 'resolved', title: 'REVIEW', statuses: ['resolved'], dotClass: 'bg-brand-600' },
  { key: 'closed', title: 'COMPLETE', statuses: ['closed'], dotClass: 'bg-emerald-700' },
]

const KanbanColumn = memo(function KanbanColumn({
  column,
  tickets,
  usersMap,
  developersMap,
  onCardClick,
  onPeek,
}) {
  const { isOver, setNodeRef } = useDroppable({ id: column.key })

  return (
    <div className="min-w-[260px] w-[260px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-col">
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
              assignee={
                (t.ownerAgentId || t.assigneeId)
                  ? usersMap[t.ownerAgentId || t.assigneeId]
                  : null
              }
              developerName={t.devAssigneeId ? developersMap[t.devAssigneeId]?.name : null}
              onClick={() => onCardClick?.(t.id)}
              onPeek={onPeek}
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
  const messages = useTicketStore((s) => s.messages)
  const moveTicket = useTicketStore((s) => s.moveTicket)
  const requestApproval = useTicketStore((s) => s.requestApproval)
  const users = useUserStore((s) => s.users)
  const developers = useUserStore((s) => s.developers)
  const addToast = useToastStore((s) => s.addToast)

  const [search, setSearch] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [myTicketsOnly, setMyTicketsOnly] = useState(false)
  const [activeDragTicket, setActiveDragTicket] = useState(null)
  const [peekTicket, setPeekTicket] = useState(null)
  const [devPromptTicket, setDevPromptTicket] = useState(null)
  const [devModule, setDevModule] = useState('')
  const [devDesc, setDevDesc] = useState('')
  const [devLogs, setDevLogs] = useState('')
  const [devSteps, setDevSteps] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  )

  const isAgent = isAgentRole(normalizeRole(currentUser?.role, currentUser?.tier))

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

  const developersMap = useMemo(() => {
    const map = {}
    developers
      .filter((d) => d.companyId === currentUser?.companyId)
      .forEach((d) => {
        map[d.id] = d
      })
    return map
  }, [developers, currentUser?.companyId])

  const staffOptions = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return isAgentRole(r) || r === 'MANAGER'
      }),
    [companyUsers]
  )

  const visibleTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (isAgent && t.ownerAgentId !== currentUser.id && t.assigneeId !== currentUser.id) {
        return false
      }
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
      targetColumn.key === 'with_developer' ? 'approval' : targetColumn.statuses[0]

    if (!canTransition(currentUser.role, ticket.status, targetStatus)) {
      addToast({
        title: 'Transition blocked',
        message: getTransitionError(currentUser.role, ticket.status, targetStatus),
        type: 'error',
      })
      return
    }

    if (targetColumn.key === 'with_developer' && ticket.status === 'in_progress') {
      setDevPromptTicket(ticket)
      setDevModule('')
      setDevDesc('')
      setDevLogs('')
      setDevSteps(ticket.stepsToReproduce || '')
      return
    }

    moveTicket(ticket.id, targetStatus, currentUser)
  }

  const handleConfirmDevBlueprint = (e) => {
    e.preventDefault()
    if (!devPromptTicket || !currentUser) return
    if (!devDesc.trim() || !devLogs.trim() || !devSteps.trim()) {
      addToast({
        title: 'Blueprint step incomplete',
        message: 'Notes, diagnostic logs, and steps to reproduce are required.',
        type: 'error',
      })
      return
    }
    requestApproval(
      devPromptTicket.id,
      {
        module: devModule || 'Core Service',
        description: devDesc,
        logs: devLogs,
        stepsToReproduce: devSteps,
        riskLevel: devPromptTicket.priority === 'high' ? 'high' : 'medium',
      },
      currentUser
    )
    setDevPromptTicket(null)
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
            options={TICKET_STATUSES.map((s) => ({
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
        <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.key}
              column={col}
              tickets={visibleTickets.filter((t) => col.statuses.includes(t.status))}
              usersMap={usersMap}
              developersMap={developersMap}
              onCardClick={onSelectTicket}
              onPeek={(t) => setPeekTicket(t)}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDragTicket ? (
            <TicketCard
              ticket={activeDragTicket}
              assignee={
                (activeDragTicket.ownerAgentId || activeDragTicket.assigneeId)
                  ? usersMap[activeDragTicket.ownerAgentId || activeDragTicket.assigneeId]
                  : null
              }
              developerName={
                activeDragTicket.devAssigneeId
                  ? developersMap[activeDragTicket.devAssigneeId]?.name
                  : null
              }
              isOverlay
            />
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Ticket Peek Modal */}
      <Modal
        open={Boolean(peekTicket)}
        onClose={() => setPeekTicket(null)}
        title={peekTicket ? `${peekTicket.id} — Quick Peek` : 'Ticket Peek'}
        size="md"
        footer={
          peekTicket && (
            <>
              <Button variant="secondary" onClick={() => setPeekTicket(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const id = peekTicket.id
                  setPeekTicket(null)
                  onSelectTicket?.(id)
                }}
              >
                Open Full Detail
              </Button>
            </>
          )
        }
      >
        {peekTicket && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={peekTicket.status} />
              <PriorityBadge priority={peekTicket.priority} />
              <SLARing ticket={peekTicket} size="sm" showLabel />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-ink-900">{peekTicket.title}</h4>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                {peekTicket.description}
              </p>
            </div>
            {peekTicket.product && (
              <div className="text-xs text-slate-500 flex flex-wrap gap-3">
                <span>Product: <strong className="text-ink-900">{peekTicket.product}</strong></span>
                {peekTicket.version && <span>v{peekTicket.version}</span>}
                {peekTicket.environment && <span>Env: {peekTicket.environment}</span>}
              </div>
            )}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Latest Public Update
              </div>
              {(() => {
                const latest = messages
                  .filter((m) => m.ticketId === peekTicket.id && m.type !== 'internal')
                  .slice(-1)[0]
                return latest ? (
                  <p className="text-xs text-slate-700">
                    {latest.body}{' '}
                    <span className="text-slate-400">({formatRelativeTime(latest.createdAt)})</span>
                  </p>
                ) : (
                  <p className="text-xs text-slate-400">No public messages yet.</p>
                )
              })()}
            </div>
          </div>
        )}
      </Modal>

      {/* Blueprint Developer Handoff Modal */}
      <Modal
        open={Boolean(devPromptTicket)}
        onClose={() => setDevPromptTicket(null)}
        title={`Developer Handoff Required (${devPromptTicket?.id || ''})`}
        description="Blueprint gate: summarize the issue, diagnostic logs, and steps to reproduce before requesting developer approval."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDevPromptTicket(null)}>
              Cancel
            </Button>
            <Button type="submit" form="kanban-dev-blueprint-form">
              Submit Request
            </Button>
          </>
        }
      >
        <form id="kanban-dev-blueprint-form" onSubmit={handleConfirmDevBlueprint} className="space-y-3.5">
          <Input
            label="Target Module"
            placeholder="e.g., auth-jwt / webhook-worker"
            value={devModule}
            onChange={(e) => setDevModule(e.target.value)}
            required
          />
          <Textarea
            label="Troubleshooting Notes"
            placeholder="What did L1/L2 already verify?"
            value={devDesc}
            onChange={(e) => setDevDesc(e.target.value)}
            rows={2}
            required
          />
          <Textarea
            label="Steps to Reproduce"
            placeholder="1. Open... 2. Click... 3. Observe error"
            value={devSteps}
            onChange={(e) => setDevSteps(e.target.value)}
            rows={2}
            required
          />
          <Textarea
            label="Error Logs / Payload"
            placeholder="Paste stack trace or request ID..."
            value={devLogs}
            onChange={(e) => setDevLogs(e.target.value)}
            rows={2}
            required
          />
        </form>
      </Modal>
    </div>
  )
}
