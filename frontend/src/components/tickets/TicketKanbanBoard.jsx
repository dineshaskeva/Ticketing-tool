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
import { TicketCard } from '@/components/cards/TicketCard'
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
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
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
import { cn } from '@/utils/helpers/cn'
import { formatRelativeTime } from '@/utils/helpers/formatters'

const COLUMNS = [
  { key: 'new', title: 'NEW', statuses: ['new'], dotClass: 'ticket-kanban-board-new-dot' },
  { key: 'assigned', title: 'TO DO', statuses: ['assigned'], dotClass: 'ticket-kanban-board-assigned-dot' },
  { key: 'in_progress', title: 'IN PROGRESS', statuses: ['in_progress'], dotClass: 'bar-success' },
  { key: 'on_hold', title: 'ON HOLD', statuses: ['on_hold'], dotClass: 'bar-warning' },
  { key: 'resolved', title: 'REVIEW', statuses: ['resolved'], dotClass: 'bar-primary' },
  { key: 'closed', title: 'COMPLETE', statuses: ['closed'], dotClass: 'ticket-kanban-board-closed-dot' },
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
    <div className="ticket-kanban-board-title-card">
      {/* Column Header matching AskEva CRM reference */}
      <div className="ticket-kanban-board-title-bar">
        <div className="row-shrink">
          <span className={cn('ticket-kanban-board-label', column.dotClass)} />
          <span className="ticket-kanban-board-title-label">
            {column.title}
          </span>
        </div>
        <span className="ticket-kanban-board-label-2">
          {tickets.length}
        </span>
      </div>

      {/* Dashed Inner Drop-zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'ticket-kanban-board-panel',
          isOver
            ? 'ticket-kanban-board-panel-over'
            : 'ticket-kanban-board-panel-not-over'
        )}
      >
        {tickets.length === 0 ? (
          <div className="ticket-kanban-board-tickets-column">
            <ClipboardList className="ticket-kanban-board-clipboard-list-icon" />
            <span className="ticket-kanban-board-tickets-label">No tickets</span>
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
    <div className="stack-md">
      {/* CRM Style Filter Bar Card */}
      <div className="ticket-kanban-board-reset-filters-card">
        <div className="ticket-kanban-board-grid">
          {!isAgent && (
            <Select
              className="ticket-kanban-board-assigned-select"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              placeholder="Assigned to"
              options={staffOptions.map((u) => ({ value: u.id, label: u.name }))}
            />
          )}
          <Select
            className="ticket-kanban-board-assigned-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="Filter by status"
            options={TICKET_STATUSES.map((s) => ({
              value: s,
              label: STATUS_LABELS[s],
            }))}
          />
          <Select
            className="ticket-kanban-board-assigned-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            placeholder="Priority"
            options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
          />
          <Select
            className="ticket-kanban-board-assigned-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="Category"
            options={CATEGORIES}
          />
          <Select
            className="ticket-kanban-board-assigned-select"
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

        <div className="ticket-kanban-board-reset-filters-bar">
          <div className="ticket-kanban-board-reset-filters-row">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              className={cn(
                'ticket-kanban-board-reset-filters-button',
                hasActiveFilters
                  ? 'ticket-kanban-board-reset-filters-button-active-filters'
                  : 'ticket-kanban-board-reset-filters-button-not-active-filters'
              )}
            >
              <RotateCcw className="icon-xs" />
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
              <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={onCreateTicket}>
                Create Ticket
              </Button>
            </RequirePermission>
          )}
        </div>
      </div>

      {/* Count Line */}
      <div className="ticket-kanban-board-ticket-actions">
        <span className="ticket-kanban-board-ticket-label">
          {visibleTickets.length} {visibleTickets.length === 1 ? 'ticket' : 'tickets'} shown
        </span>
      </div>

      {/* Horizontal CRM Kanban Board */}
      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="ticket-kanban-board-row">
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
          <div className="stack-md">
            <div className="wrap-row">
              <StatusBadge status={peekTicket.status} />
              <PriorityBadge priority={peekTicket.priority} />
              <SLARing ticket={peekTicket} size="sm" showLabel />
            </div>
            <div>
              <h4 className="card-title-ink">{peekTicket.title}</h4>
              <p className="ticket-kanban-board-description-text">
                {peekTicket.description}
              </p>
            </div>
            {peekTicket.product && (
              <div className="ticket-kanban-board-version-row">
                <span>Product: <strong className="text-ink">{peekTicket.product}</strong></span>
                {peekTicket.version && <span>v{peekTicket.version}</span>}
                {peekTicket.environment && <span>Env: {peekTicket.environment}</span>}
              </div>
            )}
            <div className="ticket-kanban-board-latest-public-update-panel">
              <div className="caps-label-small">
                Latest Public Update
              </div>
              {(() => {
                const latest = messages
                  .filter((m) => m.ticketId === peekTicket.id && m.type !== 'internal')
                  .slice(-1)[0]
                return latest ? (
                  <p className="ticket-kanban-board-body-text">
                    {latest.body}{' '}
                    <span className="text-faint">({formatRelativeTime(latest.createdAt)})</span>
                  </p>
                ) : (
                  <p className="text-small-faint">No public messages yet.</p>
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
        <form id="kanban-dev-blueprint-form" onSubmit={handleConfirmDevBlueprint} className="stack-form">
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
