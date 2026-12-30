import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Copy,
  Eye,
  FolderOpen,
  MoreVertical,
  Plus,
  Ticket,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  Button,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  SearchInput,
  Skeleton,
  SkeletonCard,
  StatCard,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate } from '@/utils/helpers/formatters'

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo', group: 'resolved' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald', group: 'closed' }
  return { label: 'Open', tone: 'blue', group: 'open' }
}

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'resolved', label: 'Review' },
  { key: 'closed', label: 'Complete' },
]

export default function MyTicketsPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const addToast = useToastStore((s) => s.addToast)

  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)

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

  const counts = useMemo(
    () => ({
      all: myTickets.length,
      resolved: myTickets.filter((t) => t.status === 'resolved').length,
      closed: myTickets.filter((t) => t.status === 'closed').length,
    }),
    [myTickets]
  )

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return myTickets.filter((t) => {
      if (filter === 'resolved' && t.status !== 'resolved') return false
      if (filter === 'closed' && t.status !== 'closed') return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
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
        <Skeleton className="h-64 w-full rounded-xl" />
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
            Create support requests, monitor ticket status, and chat with our specialists.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="All Tickets"
          value={counts.all}
          icon={<FolderOpen className="w-5 h-5" />}
          tone="sky"
          subtitle="Total submitted requests"
          index={0}
        />
        <StatCard
          title="Review"
          value={counts.resolved}
          icon={<Eye className="w-5 h-5" />}
          tone="amber"
          subtitle="Ready for verification"
          index={1}
        />
        <StatCard
          title="Complete"
          value={counts.closed}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          subtitle="Completed requests"
          index={2}
        />
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                  active
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'px-1.5 py-0.2 rounded-full text-[10px] font-semibold tabular-nums',
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
                  )}
                >
                  {counts[tab.key] || 0}
                </span>
              </button>
            )
          })}
        </div>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by #ASK-ID, subject, or department..."
          className="sm:w-80"
        />
      </div>

      {/* Tickets Table */}
      {filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="w-6 h-6" />}
          title={myTickets.length === 0 ? 'No support tickets yet' : 'No matching tickets'}
          description={
            myTickets.length === 0
              ? 'Need help from our team? Create your first ticket and get an instant tracking ID.'
              : 'Try clearing your search query or switching filter.'
          }
          action={
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
              Create Ticket
            </Button>
          }
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-brand-700 text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-5 whitespace-nowrap">Ticket ID</th>
                  <th className="py-3.5 px-5">Subject</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Department</th>
                  <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredTickets.map((ticket) => {
                  const customerStatus = getCustomerStatusMeta(ticket.status)
                  const openTicketInAllTickets = () =>
                    navigate(`/customer/all-tickets?ticket=${encodeURIComponent(ticket.id)}`)
                  return (
                    <tr
                      key={ticket.id}
                      onClick={openTicketInAllTickets}
                      className="hover:bg-brand-50/40 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5 align-middle whitespace-nowrap">
                        <div className="font-mono text-sm font-semibold text-brand-700">
                          {ticket.id}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {ticket.category || 'Support'}
                        </div>
                      </td>

                      <td className="py-4 px-5 align-middle max-w-md">
                        <div className="font-semibold text-slate-900 truncate">
                          {ticket.title}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          Created {formatDate(ticket.createdAt)}
                        </div>
                      </td>

                      <td className="py-4 px-5 align-middle whitespace-nowrap">
                        <span className="text-xs font-medium text-slate-700">
                          {ticket.department || ticket.category || '—'}
                        </span>
                      </td>

                      <td className="py-4 px-5 align-middle whitespace-nowrap">
                        <Badge tone={customerStatus.tone} dot>
                          {customerStatus.label}
                        </Badge>
                      </td>

                      <td
                        className="py-4 px-5 align-middle text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex justify-end">
                          <Dropdown
                            align="right"
                            trigger={
                              <button
                                type="button"
                                aria-label={`Actions for ${ticket.id}`}
                                title="Ticket actions"
                                className="w-8 h-8 rounded-lg bg-brand-50 hover:bg-brand-100 border border-brand-100 text-brand-700 inline-flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            }
                            items={[
                              {
                                key: 'track',
                                label: 'Open in All Tickets',
                                icon: <Eye className="w-3.5 h-3.5" />,
                                onClick: openTicketInAllTickets,
                              },
                              ...(ticket.status === 'resolved'
                                ? [
                                    {
                                      key: 'approve',
                                      label: 'Approve Fix',
                                      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                                      onClick: () => customerApproveReview(ticket.id, currentUser),
                                    },
                                  ]
                                : []),
                              {
                                key: 'copy',
                                label: 'Copy Ticket ID',
                                icon: <Copy className="w-3.5 h-3.5" />,
                                onClick: () => {
                                  navigator.clipboard?.writeText(ticket.id)
                                  addToast({
                                    title: 'Ticket ID copied',
                                    message: ticket.id,
                                    type: 'info',
                                  })
                                },
                              },
                              { divider: true },
                              {
                                key: 'delete',
                                label: 'Delete Ticket',
                                icon: <Trash2 className="w-3.5 h-3.5" />,
                                danger: true,
                                onClick: () => setConfirmDeleteTicket(ticket),
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteTicket)}
        onClose={() => setConfirmDeleteTicket(null)}
        onConfirm={() => {
          if (confirmDeleteTicket) {
            deleteTicket(confirmDeleteTicket.id)
            setConfirmDeleteTicket(null)
          }
        }}
        title="Delete Support Ticket"
        description={
          confirmDeleteTicket
            ? `Permanently delete ${confirmDeleteTicket.id} ("${confirmDeleteTicket.title}")? This cannot be undone.`
            : ''
        }
        confirmText="Delete Ticket"
        danger
      />
    </div>
  )
}
