import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, GitPullRequest, Globe, Kanban, List, Mail, MessageCircle, Phone, Play, Ticket } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  PriorityBadge,
  SearchInput,
  Skeleton,
  SkeletonCard,
  SLARing,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/ui'
import { SOURCE_LABELS } from '@/services/ticketService'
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

export default function AgentTicketsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const moveTicket = useTicketStore((s) => s.moveTicket)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('active')
  const [viewMode, setViewMode] = useState('list')
  const [search, setSearch] = useState('')
  const [drawerTicketId, setDrawerTicketId] = useState(() => searchParams.get('ticket'))

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setDrawerTicketId(qTicket)
  }, [searchParams])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.assigneeId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const activeList = useMemo(
    () =>
      myTickets
        .filter((t) => ['assigned', 'in_progress', 'jira_dev'].includes(t.status))
        .sort((a, b) => getSlaStatus(a).remainingMs - getSlaStatus(b).remainingMs),
    [myTickets]
  )

  const approvalList = useMemo(
    () =>
      myTickets
        .filter((t) => t.status === 'approval')
        .sort((a, b) => getSlaStatus(a).remainingMs - getSlaStatus(b).remainingMs),
    [myTickets]
  )

  const resolvedList = useMemo(
    () =>
      myTickets
        .filter((t) => ['resolved', 'closed'].includes(t.status))
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()),
    [myTickets]
  )

  const displayedList = useMemo(() => {
    const base =
      activeTab === 'active'
        ? activeList
        : activeTab === 'approval'
        ? approvalList
        : resolvedList
    const q = search.trim().toLowerCase()
    if (!q) return base
    return base.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    )
  }, [activeTab, activeList, approvalList, resolvedList, search])

  const getCustomer = (id) => users.find((u) => u.id === id) || null

  const closeDrawer = () => {
    setDrawerTicketId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Active Assigned"
          value={activeList.length}
          icon={<Clock className="w-5 h-5" />}
          tone="indigo"
          subtitle="Sorted by SLA urgency"
          index={0}
        />
        <StatCard
          title="Waiting for Approval"
          value={approvalList.length}
          icon={<GitPullRequest className="w-5 h-5" />}
          tone="amber"
          subtitle="Code changes under review"
          index={1}
        />
        <StatCard
          title="Resolved by You"
          value={resolvedList.length}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          subtitle="Completed tickets"
          index={2}
        />
      </div>

      {/* Tabs + View Switcher + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {viewMode === 'list' ? (
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { key: 'active', label: 'Active', count: activeList.length },
              { key: 'approval', label: 'Waiting for approval', count: approvalList.length },
              { key: 'resolved', label: 'Resolved', count: resolvedList.length },
            ]}
          />
        ) : (
          <div className="text-sm font-medium text-slate-600">
            Kanban Board — My Assigned Tickets
          </div>
        )}
        <div className="flex items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shrink-0">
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
          {viewMode === 'list' && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search #ASK-ID or title..."
              className="sm:w-64"
            />
          )}
        </div>
      </div>

      {/* Ticket Cards or Kanban */}
      {viewMode === 'kanban' ? (
        <TicketKanbanBoard onSelectTicket={setDrawerTicketId} />
      ) : displayedList.length === 0 ? (
        <EmptyState
          icon={<Ticket className="w-6 h-6" />}
          title="No tickets in this view"
          description="Assigned tickets matching this tab will appear here sorted by SLA urgency."
        />
      ) : (
        <div className="space-y-3">
          {displayedList.map((ticket) => {
            const customer = getCustomer(ticket.customerId)
            const SourceIcon = SOURCE_ICON[ticket.source] || Globe
            return (
              <div
                key={ticket.id}
                onClick={() => setDrawerTicketId(ticket.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setDrawerTicketId(ticket.id)
                  }
                }}
                className="group bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-brand-300 hover:shadow transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                      {ticket.id}
                    </span>
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                    {ticket.jiraKey && <Badge tone="purple">{ticket.jiraKey}</Badge>}
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <SourceIcon className="w-3.5 h-3.5 text-slate-400" />
                      {SOURCE_LABELS[ticket.source]}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-700 truncate">
                    {ticket.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {customer && (
                      <span className="inline-flex items-center gap-1.5">
                        <Avatar name={customer.name} size="xs" />
                        <span>{customer.name}</span>
                      </span>
                    )}
                    <span>•</span>
                    <span>{ticket.category}</span>
                    <span>•</span>
                    <span>Updated {formatRelativeTime(ticket.updatedAt)}</span>
                  </div>
                </div>

                <div
                  className="flex items-center gap-4 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <SLARing ticket={ticket} size="md" showLabel />
                  {ticket.status === 'assigned' && (
                    <Button
                      size="sm"
                      leftIcon={<Play className="w-3.5 h-3.5" />}
                      onClick={() => moveTicket(ticket.id, 'in_progress', currentUser, 'Agent started work')}
                    >
                      Start
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={closeDrawer}
      />
    </div>
  )
}
