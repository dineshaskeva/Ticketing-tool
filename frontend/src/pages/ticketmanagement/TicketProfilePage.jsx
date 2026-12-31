import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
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
  Select,
  Skeleton,
  Table,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { customerApproveReview, deleteTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { exportToCsv, formatDate, formatDateTime } from '@/utils/helpers/formatters'
import { TicketSummaryModal } from '@/components/modals/ticketmanagement/TicketSummaryModal'

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald' }
  return { label: 'Open', tone: 'blue' }
}

export default function TicketProfilePage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)

  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [deptFilter, setDeptFilter] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [viewTicket, setViewTicket] = useState(null)
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 350)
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

  const departmentOptions = useMemo(() => {
    const vals = Array.from(
      new Set(myTickets.map((t) => t.department || t.category).filter(Boolean))
    )
    return [
      { value: '', label: 'All Departments' },
      ...vals.map((v) => ({ value: v, label: v })),
    ]
  }, [myTickets])

  const categoryOptions = useMemo(() => {
    const vals = Array.from(new Set(myTickets.map((t) => t.category).filter(Boolean)))
    return [
      { value: '', label: 'All Categories' },
      ...vals.map((v) => ({ value: v, label: v })),
    ]
  }, [myTickets])

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return myTickets.filter((t) => {
      const meta = getCustomerStatusMeta(t.status)
      if (statusFilter && meta.label.toLowerCase() !== statusFilter) return false
      if (deptFilter && (t.department || t.category) !== deptFilter) return false
      if (catFilter && t.category !== catFilter) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q)
      )
    })
  }, [myTickets, search, statusFilter, deptFilter, catFilter])

  const handleExport = () => {
    const rows = filteredTickets.map((t) => ({
      'Ticket ID': t.id,
      Subject: t.title,
      Department: t.department || t.category || '',
      Category: t.category || '',
      Status: getCustomerStatusMeta(t.status).label,
      Created: formatDateTime(t.createdAt),
    }))
    exportToCsv('ticket-history.csv', rows)
    dispatch(addToast({
      title: 'Exported ticket history',
      message: `${rows.length} row(s) downloaded as CSV.`,
      type: 'success',
    }))
  }

  if (loading) {
    return (
      <div className="stack-xl">
        <div className="row between">
          <Skeleton className="ticket-profile-skeleton" />
          <Skeleton className="ticket-profile-skeleton-2" />
        </div>
        <Skeleton className="ticket-profile-skeleton-3" />
        <Skeleton className="ticket-profile-skeleton-4" />
      </div>
    )
  }

  return (
    <div className="stack-xl">
      {/* Header matching Property Profile layout */}
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-wide">Ticket Profile</h1>
          <p className="text-body mt-0-5-secondary">
            Complete history of your submitted tickets and quick actions.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      {/* Filter Bar + Export */}
      <div className="stack-md rounded-3-border p-4 bg-surface-shadow">
        <div className="between gap-3 stack-column ticket-profile-export-column">
          <div className="grid-1 gap-3 fill-space ticket-profile-grid">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search ticket ID, subject..."
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: '', label: 'Status' },
                { value: 'open', label: 'Open' },
                { value: 'review', label: 'Review' },
                { value: 'complete', label: 'Complete' },
              ]}
            />
            <Select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              options={departmentOptions}
            />
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              options={categoryOptions}
            />
          </div>

          <Button
            variant="secondary"
            leftIcon={<Download className="icon-md" />}
            onClick={handleExport}
            disabled={filteredTickets.length === 0}
            className="keep-size"
          >
            Export
          </Button>
        </div>

        {/* Ticket History Table (Row click does NOT navigate to Track Ticket Progress) */}
        {filteredTickets.length === 0 ? (
          <EmptyState
            icon={<Ticket className="icon-xl" />}
            title={myTickets.length === 0 ? 'No ticket history yet' : 'No matching tickets'}
            description={
              myTickets.length === 0
                ? 'Click Create Ticket above to log your first support request.'
                : 'Try adjusting your search or filter selections.'
            }
            action={
              <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
                Create Ticket
              </Button>
            }
          />
        ) : (
          <div className="rounded-3-border overflow-hidden">
            <div className="table-scroll">
              <Table
                columns={[
                  {
                    key: 'ticket_id',
                    label: 'Ticket ID',
                    headerClassName: 'nowrap data-cell-wide',
                    className: 'nowrap p-4x5 valign-middle',
                    render: (ticket) => (
                      <span className="text-body mono-semibold-primary-dark">
                        {ticket.id}
                      </span>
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
                      {ticket.subject && ticket.subject !== ticket.title && (
                        <div className="clip-muted text-small mt-0-5">
                          {ticket.subject}
                        </div>
                      )}</>
                    ),
                  },
                  {
                    key: 'department',
                    label: 'Department',
                    headerClassName: 'nowrap data-cell-wide',
                    className: 'text-small nowrap medium p-4x5 text-body-2 ticket-profile-department-table-cell',
                    render: (ticket) => ticket.department || '—',
                  },
                  {
                    key: 'category',
                    label: 'Category',
                    headerClassName: 'nowrap data-cell-wide',
                    className: 'nowrap p-4x5 valign-middle',
                    render: (ticket) => <Badge tone="slate">{ticket.category || 'Support'}</Badge>,
                  },
                  {
                    key: 'status',
                    label: 'Status',
                    headerClassName: 'nowrap data-cell-wide',
                    className: 'nowrap p-4x5 valign-middle',
                    render: (ticket) => {
                      const statusMeta = getCustomerStatusMeta(ticket.status)
                      return (
                        <Badge tone={statusMeta.tone} dot>
                        {statusMeta.label}
                      </Badge>
                      )
                    },
                  },
                  {
                    key: 'created',
                    label: 'Created',
                    headerClassName: 'nowrap data-cell-wide',
                    className: 'text-small nowrap text-secondary p-4x5 valign-middle',
                    render: (ticket) => formatDate(ticket.createdAt),
                  },
                  {
                    key: 'action',
                    label: 'Action',
                    headerClassName: 'text-right nowrap data-cell-wide',
                    className: 'text-right nowrap p-4x5 valign-middle',
                    render: (ticket) => (
                      <div className="justify-end inline-flex">
                        <Dropdown
                          align="right"
                          trigger={
                            <Button
                              variant="plain"
                              aria-label={`Actions for ${ticket.id}`}
                              title="Ticket actions"
                              className="inline-row hover-bg-primary-100 size-8 clickable text-primary-dark ticket-profile-button"
                            >
                              <MoreVertical className="icon-md" />
                            </Button>
                          }
                          items={[
                            {
                              key: 'details',
                              label: 'View Summary',
                              icon: <Eye className="icon-sm" />,
                              onClick: () => setViewTicket(ticket),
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
                    ),
                  },
                ]}
                data={filteredTickets}
                rowKey="id"
                headerRowClassName="text-11px bold caps on-primary ticket-profile-ticket-id-table-row"
                className="text-body"
              />
            </div>
          </div>
        )}
      </div>

      {/* Lightweight Summary Modal (stays in Ticket Profile) */}
      <TicketSummaryModal
        viewTicket={viewTicket}
        setViewTicket={setViewTicket}
        getCustomerStatusMeta={getCustomerStatusMeta}
      />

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
