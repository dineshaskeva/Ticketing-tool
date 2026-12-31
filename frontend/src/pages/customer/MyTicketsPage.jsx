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
      <div className="stack-xl">
        <div className="bar">
          <Skeleton className="my-tickets-skeleton" />
          <Skeleton className="my-tickets-skeleton-2" />
        </div>
        <div className="three-column-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <Skeleton className="my-tickets-skeleton-3" />
      </div>
    )
  }

  return (
    <div className="stack-xl">
      {/* Greeting Header */}
      <div className="my-tickets-hello-column">
        <div>
          <h1 className="page-title-soft">Hello, {firstName}</h1>
          <p className="page-subtitle-dark">
            Create support requests, monitor ticket status, and chat with our specialists.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      {/* 3 Summary KPI Cards */}
      <div className="three-column-grid">
        <StatCard
          title="All Tickets"
          value={counts.all}
          icon={<FolderOpen className="icon-lg" />}
          tone="sky"
          subtitle="Total submitted requests"
          index={0}
        />
        <StatCard
          title="Review"
          value={counts.resolved}
          icon={<Eye className="icon-lg" />}
          tone="amber"
          subtitle="Ready for verification"
          index={1}
        />
        <StatCard
          title="Complete"
          value={counts.closed}
          icon={<CheckCircle2 className="icon-lg" />}
          tone="emerald"
          subtitle="Completed requests"
          index={2}
        />
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="my-tickets-card">
        <div className="wrap-row-sm">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  'my-tickets-filter-button',
                  active
                    ? 'fill-primary'
                    : 'my-tickets-filter-button-inactive'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'my-tickets-label',
                    active ? 'count-on-primary' : 'my-tickets-label-inactive'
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
          className="my-tickets-search-ask-id-search"
        />
      </div>

      {/* Tickets Table */}
      {filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Ticket className="icon-xl" />}
          title={myTickets.length === 0 ? 'No support tickets yet' : 'No matching tickets'}
          description={
            myTickets.length === 0
              ? 'Need help from our team? Create your first ticket and get an instant tracking ID.'
              : 'Try clearing your search query or switching filter.'
          }
          action={
            <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
              Create Ticket
            </Button>
          }
        />
      ) : (
        <div className="table-card-small">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr className="my-tickets-ticket-id-table-row">
                  <th className="my-tickets-ticket-id-table-heading">Ticket ID</th>
                  <th className="data-cell-wide">Subject</th>
                  <th className="my-tickets-ticket-id-table-heading">Department</th>
                  <th className="my-tickets-ticket-id-table-heading">Status</th>
                  <th className="data-cell-wide-right-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="table-body-large">
                {filteredTickets.map((ticket) => {
                  const customerStatus = getCustomerStatusMeta(ticket.status)
                  const openTicketInAllTickets = () =>
                    navigate(`/customer/all-tickets?ticket=${encodeURIComponent(ticket.id)}`)
                  return (
                    <tr
                      key={ticket.id}
                      onClick={openTicketInAllTickets}
                      className="my-tickets-open-ticket-tickets-table-row"
                    >
                      <td className="my-tickets-id-table-cell">
                        <div className="my-tickets-id-text">
                          {ticket.id}
                        </div>
                        <div className="my-tickets-category-text">
                          {ticket.category || 'Support'}
                        </div>
                      </td>

                      <td className="my-tickets-title-table-cell">
                        <div className="my-tickets-title-text">
                          {ticket.title}
                        </div>
                        <div className="text-small-muted-spaced">
                          Created {formatDate(ticket.createdAt)}
                        </div>
                      </td>

                      <td className="my-tickets-id-table-cell">
                        <span className="my-tickets-label-2">
                          {ticket.department || ticket.category || '—'}
                        </span>
                      </td>

                      <td className="my-tickets-id-table-cell">
                        <Badge tone={customerStatus.tone} dot>
                          {customerStatus.label}
                        </Badge>
                      </td>

                      <td
                        className="my-tickets-table-cell"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="my-tickets-actions">
                          <Dropdown
                            align="right"
                            trigger={
                              <button
                                type="button"
                                aria-label={`Actions for ${ticket.id}`}
                                title="Ticket actions"
                                className="my-tickets-button"
                              >
                                <MoreVertical className="icon-md" />
                              </button>
                            }
                            items={[
                              {
                                key: 'track',
                                label: 'Open in All Tickets',
                                icon: <Eye className="icon-sm" />,
                                onClick: openTicketInAllTickets,
                              },
                              ...(ticket.status === 'resolved'
                                ? [
                                    {
                                      key: 'approve',
                                      label: 'Approve Fix',
                                      icon: <CheckCircle2 className="icon-sm" />,
                                      onClick: () => customerApproveReview(ticket.id, currentUser),
                                    },
                                  ]
                                : []),
                              {
                                key: 'copy',
                                label: 'Copy Ticket ID',
                                icon: <Copy className="icon-sm" />,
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
                                icon: <Trash2 className="icon-sm" />,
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
