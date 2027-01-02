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
  Table,
  WelcomeBanner,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { customerApproveReview, deleteTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate } from '@/utils/helpers/formatters'
import { getMyTicketsFilterTabs } from '@/utils/entities/ticketUtils'

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo', group: 'resolved' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald', group: 'closed' }
  return { label: 'Open', tone: 'blue', group: 'open' }
}

const FILTER_TABS = getMyTicketsFilterTabs()

export default function MyTicketsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)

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

  if (loading) {
    return (
      <div className="stack-xl">
        <div className="row between">
          <Skeleton className="my-tickets-skeleton" />
          <Skeleton className="my-tickets-skeleton-2" />
        </div>
        <div className="grid-1 gap-4 three-column-grid">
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
      {/* Header */}
      <div className="stack-column-gap-4 my-tickets-hello-column">
        <div>
          <h1 className="page-title">My Support Requests</h1>
          <p className="text-body mt-0-5-secondary">
            Create support requests, monitor ticket status, and chat with our specialists.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      <WelcomeBanner
        message="here is where your requests stand"
        stats={[{ label: 'Open requests', value: counts.all - counts.resolved - counts.closed }]}
      />

      {/* 3 Summary KPI Cards */}
      <div className="grid-1 gap-4 three-column-grid">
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
      <div className="rounded-3-border between gap-3 p-4 stack-column my-tickets-card">
        <div className="wrap-row-sm">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key
            return (
              <Button
                key={tab.key}
                variant="plain"
                onClick={() => setFilter(tab.key)}
                className={cn(
                  'inline-row text-small gap-1-5 medium clickable my-tickets-filter-button',
                  active
                    ? 'fill-primary'
                    : 'option-idle bg-surface-subtle my-tickets-filter-button-inactive'
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    'rounded-full text-10px text-semibold tabular my-tickets-label',
                    active ? 'on-primary count-on-primary' : 'text-secondary bg-surface'
                  )}
                >
                  {counts[tab.key] || 0}
                </span>
              </Button>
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
            <Table
              columns={[
                {
                  key: 'ticket_id',
                  label: 'Ticket ID',
                  headerClassName: 'nowrap data-cell-wide',
                  className: 'nowrap p-4x5 valign-middle',
                  render: (ticket) => (
                    <><div className="text-body mono-semibold-primary-dark">
                      {ticket.id}
                    </div>
                    <div className="text-small text-faint mt-0-5">
                      {ticket.category || 'Support'}
                    </div></>
                  ),
                },
                {
                  key: 'subject',
                  label: 'Subject',
                  headerClassName: 'data-cell-wide',
                  className: 'p-4x5 valign-middle max-w-112',
                  render: (ticket) => (
                    <><div className="ellipsis text-semibold text-strong-2">
                      {ticket.title}
                    </div>
                    <div className="text-small text-muted mt-0-5">
                      Created {formatDate(ticket.createdAt)}
                    </div></>
                  ),
                },
                {
                  key: 'department',
                  label: 'Department',
                  headerClassName: 'nowrap data-cell-wide',
                  className: 'nowrap p-4x5 valign-middle',
                  render: (ticket) => (
                    <span className="text-small medium text-body-2">
                      {ticket.department || ticket.category || '—'}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  label: 'Status',
                  headerClassName: 'nowrap data-cell-wide',
                  className: 'nowrap p-4x5 valign-middle',
                  render: (ticket) => {
                    const customerStatus = getCustomerStatusMeta(ticket.status)
                    return (
                      <Badge tone={customerStatus.tone} dot>
                      {customerStatus.label}
                    </Badge>
                    )
                  },
                },
                {
                  key: 'action',
                  label: 'Action',
                  headerClassName: 'text-right nowrap data-cell-wide',
                  className: 'text-right nowrap p-4x5 valign-middle',
                  cellProps: () => ({ onClick: (e) => e.stopPropagation() }),
                  render: (ticket) => {
                    const openTicketInAllTickets = () =>
                      navigate(`/customer/all-tickets?ticket=${encodeURIComponent(ticket.id)}`)
                    return (
                      <div className="justify-end inline-flex">
                      <Dropdown
                        align="right"
                        trigger={
                          <Button
                            variant="plain"
                            aria-label={`Actions for ${ticket.id}`}
                            title="Ticket actions"
                            className="inline-row hover-bg-primary-100 size-8 clickable text-primary-dark my-tickets-button"
                          >
                            <MoreVertical className="icon-md" />
                          </Button>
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
                                  onClick: () => dispatch(customerApproveReview(ticket.id, currentUser)),
                                },
                              ]
                            : []),
                          {
                            key: 'copy',
                            label: 'Copy Ticket ID',
                            icon: <Copy className="icon-sm" />,
                            onClick: () => {
                              navigator.clipboard?.writeText(ticket.id)
                              dispatch(addToast({
                                title: 'Ticket ID copied',
                                message: ticket.id,
                                type: 'info',
                              }))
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
                    )
                  },
                },
              ]}
              data={filteredTickets}
              rowKey="id"
              headerRowClassName="text-11px bold caps on-primary my-tickets-ticket-id-table-row"
              rowClassName="hover-bg-primary-50-40 clickable"
              onRowClick={(ticket) => {
                    const openTicketInAllTickets = () =>
                      navigate(`/customer/all-tickets?ticket=${encodeURIComponent(ticket.id)}`)
                    return openTicketInAllTickets()
                  }}
              className="text-body"
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteTicket)}
        onClose={() => setConfirmDeleteTicket(null)}
        onConfirm={() => {
          if (confirmDeleteTicket) {
            dispatch(deleteTicket(confirmDeleteTicket.id))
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
