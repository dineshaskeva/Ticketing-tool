import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  GitPullRequest,
  Globe,
  Kanban,
  Keyboard,
  List,
  Mail,
  MessageCircle,
  MoreVertical,
  PauseCircle,
  Phone,
  Play,
  Ticket,
} from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { TicketKanbanBoard } from '@/components/tickets/TicketKanbanBoard'
import {
  Avatar,
  Badge,
  Button,
  Dropdown,
  EmptyState,
  Modal,
  PriorityBadge,
  SearchInput,
  Skeleton,
  SkeletonCard,
  SLARing,
  StatCard,
  StatusBadge,
  Tabs,
} from '@/components/ui'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { getRoleLabel } from '@/services/permissions'
import { SOURCE_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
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
  const [savedView, setSavedView] = useState('all')
  const [viewMode, setViewMode] = useState('list') // list | kanban | countdown | priority
  const [search, setSearch] = useState('')
  const [peekTicket, setPeekTicket] = useState(null)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [drawerTicketId, setDrawerTicketId] = useState(() => searchParams.get('ticket'))

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleKeys = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return
      }
      if (e.key === '1') setViewMode('list')
      else if (e.key === '2') setViewMode('kanban')
      else if (e.key === '3') setViewMode('countdown')
      else if (e.key === '4') setViewMode('priority')
      else if (e.key === '?') setShortcutsOpen((o) => !o)
    }
    window.addEventListener('keydown', handleKeys)
    return () => window.removeEventListener('keydown', handleKeys)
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
          (t.ownerAgentId === currentUser?.id || t.assigneeId === currentUser?.id)
      ),
    [tickets, currentUser]
  )

  const activeList = useMemo(
    () =>
      myTickets
        .filter((t) => ['assigned', 'in_progress', 'on_hold', 'jira_dev'].includes(t.status))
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
    let base =
      activeTab === 'active'
        ? activeList
        : activeTab === 'approval'
        ? approvalList
        : resolvedList

    if (savedView === 'my_open') {
      base = myTickets.filter((t) => !['resolved', 'closed'].includes(t.status))
    } else if (savedView === 'overdue') {
      base = myTickets.filter(
        (t) => !['resolved', 'closed', 'on_hold'].includes(t.status) && getSlaStatus(t).breached
      )
    } else if (savedView === 'on_hold') {
      base = myTickets.filter((t) => t.status === 'on_hold')
    }

    const q = search.trim().toLowerCase()
    if (q) {
      base = base.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
    }

    if (viewMode === 'countdown') {
      return [...base].sort((a, b) => getSlaStatus(a).remainingMs - getSlaStatus(b).remainingMs)
    }
    if (viewMode === 'priority') {
      const rank = { high: 0, medium: 1, low: 2 }
      return [...base].sort((a, b) => (rank[a.priority] ?? 3) - (rank[b.priority] ?? 3))
    }
    return base
  }, [activeTab, savedView, viewMode, myTickets, activeList, approvalList, resolvedList, search])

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
      {/* Personal Tier Banner + Keyboard Shortcuts */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Badge tone={currentUser?.tier === 'L1' ? 'rose' : 'sky'}>
            {getRoleLabel(currentUser)}
          </Badge>
          <span className="text-xs text-slate-600">
            {currentUser?.tier === 'L1'
              ? 'Handling High priority escalations & critical SLA queues'
              : 'Handling Medium & Low technical support queues'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setShortcutsOpen(true)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 self-start sm:self-auto cursor-pointer"
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span>Shortcuts (?)</span>
        </button>
      </div>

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

      {/* Tabs + 4-Mode View Switcher + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {viewMode !== 'kanban' ? (
          <Tabs
            activeTab={activeTab}
            onChange={(k) => {
              setActiveTab(k)
              setSavedView('all')
            }}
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
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-1 shrink-0 gap-0.5">
            {[
              { key: 'list', label: 'List', icon: List },
              ...(hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board')
                ? [{ key: 'kanban', label: 'Kanban', icon: Kanban }]
                : []),
              { key: 'countdown', label: 'Countdown', icon: Clock },
              { key: 'priority', label: 'Priority', icon: Flame },
            ].map((m) => {
              const Icon = m.icon
              const active = viewMode === m.key
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setViewMode(m.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                    active
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" /> {m.label}
                </button>
              )
            })}
          </div>
          {viewMode !== 'kanban' && (
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search #ASK-ID or title..."
              className="sm:w-64"
            />
          )}
        </div>
      </div>

      {/* Saved Views Strip */}
      {viewMode !== 'kanban' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
            Saved Views:
          </span>
          {[
            { key: 'all', label: 'Tab Default' },
            { key: 'my_open', label: 'My Open' },
            { key: 'overdue', label: 'Overdue SLA' },
            { key: 'on_hold', label: 'On Hold' },
          ].map((v) => (
            <button
              key={v.key}
              type="button"
              onClick={() => setSavedView(v.key)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer',
                savedView === v.key
                  ? 'bg-brand-100 border-brand-600 text-brand-900'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-brand-300'
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      {/* Ticket Cards or Kanban */}
      {viewMode === 'kanban' && hasFeatureEntitlement(currentUser?.companyId, 'Kanban Board') ? (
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
                  } else if (e.key.toLowerCase() === 'p') {
                    e.preventDefault()
                    setPeekTicket(ticket)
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
                  className="flex items-center gap-3 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <SLARing ticket={ticket} size="md" showLabel />
                  <Dropdown
                    align="right"
                    trigger={
                      <button
                        type="button"
                        aria-label={`Actions for ${ticket.id}`}
                        title="Ticket actions"
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    }
                    items={[
                      {
                        key: 'open',
                        label: 'Open Workspace',
                        icon: <Ticket className="w-3.5 h-3.5" />,
                        onClick: () => setDrawerTicketId(ticket.id),
                      },
                      {
                        key: 'peek',
                        label: 'Quick Peek',
                        icon: <Eye className="w-3.5 h-3.5" />,
                        onClick: () => setPeekTicket(ticket),
                      },
                      ...(ticket.status === 'assigned'
                        ? [
                            {
                              key: 'start',
                              label: 'Start Work',
                              icon: <Play className="w-3.5 h-3.5" />,
                              onClick: () => moveTicket(ticket.id, 'in_progress', currentUser, 'Agent started work'),
                            },
                          ]
                        : []),
                      ...(ticket.status === 'in_progress'
                        ? [
                            {
                              key: 'hold',
                              label: 'Put On Hold',
                              icon: <PauseCircle className="w-3.5 h-3.5" />,
                              onClick: () => moveTicket(ticket.id, 'on_hold', currentUser, 'Waiting on customer or external input'),
                            },
                          ]
                        : []),
                    ]}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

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
                  setDrawerTicketId(id)
                }}
              >
                Open Full Workspace
              </Button>
            </>
          )
        }
      >
        {peekTicket && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={peekTicket.status} />
              <PriorityBadge priority={peekTicket.priority} />
              <SLARing ticket={peekTicket} size="sm" showLabel />
            </div>
            <h4 className="text-sm font-semibold text-ink-900">{peekTicket.title}</h4>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
              {peekTicket.description}
            </p>
          </div>
        )}
      </Modal>

      {/* Keyboard Shortcuts Help Modal */}
      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Agent Workspace Shortcuts"
        size="sm"
        footer={
          <Button variant="secondary" onClick={() => setShortcutsOpen(false)}>
            Done
          </Button>
        }
      >
        <div className="space-y-2 text-xs">
          {[
            { key: '1', desc: 'Switch to List mode' },
            { key: '2', desc: 'Switch to Kanban mode' },
            { key: '3', desc: 'Switch to SLA Countdown mode' },
            { key: '4', desc: 'Switch to Priority mode' },
            { key: 'P', desc: 'Peek focused ticket card' },
            { key: 'Ctrl + K', desc: 'Jump to global ticket search' },
            { key: '?', desc: 'Toggle shortcuts guide' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-b-0">
              <span className="text-slate-600">{item.desc}</span>
              <kbd className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-ink-900">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>
      </Modal>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={closeDrawer}
      />
    </div>
  )
}
