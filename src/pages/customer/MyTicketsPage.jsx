import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, FolderOpen, Plus, Star, Ticket } from 'lucide-react'
import {
  Badge,
  Button,
  EmptyState,
  PriorityBadge,
  SearchInput,
  Skeleton,
  SkeletonCard,
  StatCard,
  StatusBadge,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { cn } from '@/utils/cn'
import { formatDate, formatRelativeTime } from '@/utils/formatters'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'resolved', label: 'Resolved' },
]

export default function MyTicketsPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)

  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.customerId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const stats = useMemo(() => {
    const open = myTickets.filter((t) => ['new', 'assigned'].includes(t.status)).length
    const progress = myTickets.filter((t) =>
      ['in_progress', 'approval', 'jira_dev'].includes(t.status)
    ).length
    const resolved = myTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length
    return { open, progress, resolved }
  }, [myTickets])

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return myTickets.filter((t) => {
      if (filter === 'open' && !['new', 'assigned'].includes(t.status)) return false
      if (
        filter === 'in_progress' &&
        !['in_progress', 'approval', 'jira_dev'].includes(t.status)
      )
        return false
      if (filter === 'resolved' && !['resolved', 'closed'].includes(t.status)) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      )
    })
  }, [myTickets, filter, search])

  const firstName = currentUser?.name?.split(' ')[0] || 'there'

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-9 w-32" />
        </div>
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
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Hello, {firstName}</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track your support requests, chat with our specialists, and share feedback.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
          Raise Ticket
        </Button>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Open Tickets"
          value={stats.open}
          icon={<FolderOpen className="w-5 h-5" />}
          tone="sky"
          subtitle="Awaiting or assigned"
          index={0}
        />
        <StatCard
          title="In Progress"
          value={stats.progress}
          icon={<Clock className="w-5 h-5" />}
          tone="amber"
          subtitle="Active investigation"
          index={1}
        />
        <StatCard
          title="Resolved"
          value={stats.resolved}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          subtitle="Completed requests"
          index={2}
        />
      </div>

      {/* Filter Chips & Search */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                )}
              >
                {f.label}
              </button>
            )
          })}
        </div>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by #ASK-ID or title..."
          className="sm:w-72"
        />
      </div>

      {/* Ticket List */}
      {filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="w-6 h-6" />}
          title={myTickets.length === 0 ? 'No support tickets yet' : 'No matching tickets'}
          description={
            myTickets.length === 0
              ? 'Need help from our team? Raise your first ticket and get an instant tracking ID.'
              : 'Try clearing your search query or switching status filter.'
          }
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
              Raise a Ticket
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((ticket) => {
            const cleanId = ticket.id.replace('#', '')
            return (
              <div
                key={ticket.id}
                onClick={() => navigate(`/track/${cleanId}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    navigate(`/track/${cleanId}`)
                  }
                }}
                className="group bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:border-brand-300 hover:shadow transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded">
                      {ticket.id}
                    </span>
                    <StatusBadge status={ticket.status} />
                    <PriorityBadge priority={ticket.priority} />
                    <Badge tone="slate">{ticket.category}</Badge>
                    {ticket.rating && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {ticket.rating}/5
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-700 transition-colors truncate">
                    {ticket.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span>Created {formatDate(ticket.createdAt)}</span>
                    <span>•</span>
                    <span>Updated {formatRelativeTime(ticket.updatedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs font-medium text-brand-600 shrink-0">
                  <span>Track details</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
