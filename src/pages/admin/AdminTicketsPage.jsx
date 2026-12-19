import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Globe, Kanban, List, Mail, MessageCircle, Phone, Plus } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketForm } from '@/components/tickets/TicketForm'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Avatar,
  Button,
  DataTable,
  Drawer,
  PriorityBadge,
  RequirePermission,
  Select,
  SLARing,
  StatusBadge,
} from '@/components/ui'
import {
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
import { formatRelativeTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

const SOURCE_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

export default function AdminTicketsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [sourceFilter, setSourceFilter] = useState('')
  const [dateRange, setDateRange] = useState('all')
  const [viewMode, setViewMode] = useState('list')
  const [createOpen, setCreateOpen] = useState(false)
  const [activeTicketId, setActiveTicketId] = useState(() => searchParams.get('ticket'))

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setActiveTicketId(qTicket)
  }, [searchParams])

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const staffAssignees = useMemo(
    () => companyUsers.filter((u) => ['agent', 'tl', 'manager'].includes(u.role)),
    [companyUsers]
  )

  const getUser = (id) => companyUsers.find((u) => u.id === id) || null

  const companyTickets = useMemo(() => {
    const now = Date.now()
    const cutoffMap = {
      '24h': now - 24 * 3600 * 1000,
      '7d': now - 7 * 24 * 3600 * 1000,
      '30d': now - 30 * 24 * 3600 * 1000,
    }
    const cutoff = cutoffMap[dateRange] || 0

    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (statusFilter && t.status !== statusFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false
      if (assigneeFilter === 'unassigned' && t.assigneeId) return false
      if (assigneeFilter && assigneeFilter !== 'unassigned' && t.assigneeId !== assigneeFilter)
        return false
      if (sourceFilter && t.source !== sourceFilter) return false
      if (cutoff && new Date(t.createdAt).getTime() < cutoff) return false
      return true
    })
  }, [
    tickets,
    currentUser?.companyId,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    sourceFilter,
    dateRange,
  ])

  const closeDrawer = () => {
    setActiveTicketId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Company Tickets</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            All support requests across channels. Click any ticket to inspect or reply.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-brand-600 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>

          <RequirePermission permission="ticket.create">
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
              Create Ticket
            </Button>
          </RequirePermission>
        </div>
      </div>

      {viewMode === 'kanban' ? (
        <TicketKanbanBoard
          onSelectTicket={setActiveTicketId}
          onCreateTicket={() => setCreateOpen(true)}
        />
      ) : (
        <DataTable
        loading={loading}
        data={companyTickets}
        searchKeys={['id', 'title', 'category']}
        searchPlaceholder="Search #ASK-ID or title..."
        onRowClick={(t) => setActiveTicketId(t.id)}
        getRowTone={(t) => {
          if (['resolved', 'closed'].includes(t.status)) return 'done'
          const { riskLevel } = getSlaStatus(t)
          if (riskLevel === 'breached' || riskLevel === 'critical') return 'danger'
          return null
        }}
        filtersSlot={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              className="w-36 h-9 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All Statuses"
              options={TICKET_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
            />
            <Select
              className="w-32 h-9 text-xs"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              placeholder="All Priorities"
              options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
            />
            <Select
              className="w-40 h-9 text-xs"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              placeholder="All Assignees"
              options={[
                { value: 'unassigned', label: 'Unassigned' },
                ...staffAssignees.map((u) => ({ value: u.id, label: u.name })),
              ]}
            />
            <Select
              className="w-32 h-9 text-xs"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              placeholder="All Sources"
              options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))}
            />
            <Select
              className="w-32 h-9 text-xs"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              options={[
                { value: 'all', label: 'All Time' },
                { value: '24h', label: 'Last 24h' },
                { value: '7d', label: 'Last 7 days' },
                { value: '30d', label: 'Last 30 days' },
              ]}
            />
          </div>
        }
        columns={[
          {
            key: 'id',
            label: 'ID',
            sortable: true,
            render: (t) => (
              <span className="font-mono text-xs font-semibold text-brand-600">{t.id}</span>
            ),
          },
          {
            key: 'title',
            label: 'Subject',
            sortable: true,
            className: 'max-w-[260px] truncate font-medium text-slate-900',
          },
          {
            key: 'customerId',
            label: 'Customer',
            render: (t) => {
              const cust = getUser(t.customerId)
              return (
                <div className="flex items-center gap-2">
                  <Avatar name={cust?.name || '?'} size="xs" />
                  <span className="text-xs text-slate-700 truncate max-w-[130px]">
                    {cust?.name || 'Customer'}
                  </span>
                </div>
              )
            },
          },
          {
            key: 'priority',
            label: 'Priority',
            sortable: true,
            render: (t) => <PriorityBadge priority={t.priority} />,
          },
          {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (t) => <StatusBadge status={t.status} />,
          },
          {
            key: 'assigneeId',
            label: 'Assignee',
            render: (t) => {
              const ag = getUser(t.assigneeId)
              return ag ? (
                <span className="text-xs text-slate-700">{ag.name}</span>
              ) : (
                <span className="text-xs text-slate-400 italic">Unassigned</span>
              )
            },
          },
          {
            key: 'source',
            label: 'Source',
            render: (t) => {
              const Icon = SOURCE_ICON[t.source] || Globe
              return (
                <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                  <Icon className="w-3.5 h-3.5 text-slate-400" />
                  {SOURCE_LABELS[t.source] || t.source}
                </span>
              )
            },
          },
          {
            key: 'sla',
            label: 'SLA',
            render: (t) => <SLARing ticket={t} size="sm" />,
          },
          {
            key: 'createdAt',
            label: 'Created',
            sortable: true,
            render: (t) => (
              <span className="text-xs text-slate-500">{formatRelativeTime(t.createdAt)}</span>
            ),
          },
        ]}
        />
      )}

      {/* Staff Create Ticket Drawer */}
      <Drawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Ticket (Staff)"
        subtitle="Raise a ticket on behalf of a customer from web, phone, WhatsApp, or email."
        size="lg"
      >
        <TicketForm
          mode="staff"
          onSuccess={(created) => {
            setCreateOpen(false)
            setActiveTicketId(created.id)
          }}
          onCancel={() => setCreateOpen(false)}
        />
      </Drawer>

      {/* Ticket Detail Drawer */}
      <TicketDrawer
        ticketId={activeTicketId}
        open={Boolean(activeTicketId)}
        onClose={closeDrawer}
      />
    </div>
  )
}
