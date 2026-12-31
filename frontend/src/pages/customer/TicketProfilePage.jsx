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
  Modal,
  SearchInput,
  Select,
  Skeleton,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { exportToCsv, formatDate, formatDateTime } from '@/utils/helpers/formatters'

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald' }
  return { label: 'Open', tone: 'blue' }
}

export default function TicketProfilePage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const addToast = useToastStore((s) => s.addToast)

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
    addToast({
      title: 'Exported ticket history',
      message: `${rows.length} row(s) downloaded as CSV.`,
      type: 'success',
    })
  }

  if (loading) {
    return (
      <div className="stack-xl">
        <div className="bar">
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
      <div className="page-header-center">
        <div>
          <h1 className="page-title-wide">Ticket Profile</h1>
          <p className="page-subtitle-dark">
            Complete history of your submitted tickets and quick actions.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      {/* Filter Bar + Export */}
      <div className="ticket-profile-export-card">
        <div className="ticket-profile-export-column">
          <div className="ticket-profile-grid">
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
          <div className="framed-box">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr className="ticket-profile-ticket-id-table-row">
                    <th className="ticket-profile-ticket-id-table-heading">Ticket ID</th>
                    <th className="data-cell-wide">Subject</th>
                    <th className="ticket-profile-ticket-id-table-heading">Department</th>
                    <th className="ticket-profile-ticket-id-table-heading">Category</th>
                    <th className="ticket-profile-ticket-id-table-heading">Status</th>
                    <th className="ticket-profile-ticket-id-table-heading">Created</th>
                    <th className="data-cell-wide-right-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="table-body-large">
                  {filteredTickets.map((ticket) => {
                    const statusMeta = getCustomerStatusMeta(ticket.status)
                    return (
                      <tr key={ticket.id} className="data-row">
                        <td className="ticket-profile-id-table-cell">
                          <span className="ticket-profile-id-label">
                            {ticket.id}
                          </span>
                        </td>

                        <td className="ticket-profile-title-table-cell">
                          <div className="ticket-profile-title-text">
                            {ticket.title}
                          </div>
                          {ticket.subject && ticket.subject !== ticket.title && (
                            <div className="ticket-profile-subject-text">
                              {ticket.subject}
                            </div>
                          )}
                        </td>

                        <td className="ticket-profile-department-table-cell">
                          {ticket.department || '—'}
                        </td>

                        <td className="ticket-profile-id-table-cell">
                          <Badge tone="slate">{ticket.category || 'Support'}</Badge>
                        </td>

                        <td className="ticket-profile-id-table-cell">
                          <Badge tone={statusMeta.tone} dot>
                            {statusMeta.label}
                          </Badge>
                        </td>

                        <td className="ticket-profile-table-cell">
                          {formatDate(ticket.createdAt)}
                        </td>

                        <td className="ticket-profile-table-cell-2">
                          <div className="ticket-profile-actions">
                            <Dropdown
                              align="right"
                              trigger={
                                <button
                                  type="button"
                                  aria-label={`Actions for ${ticket.id}`}
                                  title="Ticket actions"
                                  className="ticket-profile-button"
                                >
                                  <MoreVertical className="icon-md" />
                                </button>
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
      </div>

      {/* Lightweight Summary Modal (stays in Ticket Profile) */}
      <Modal
        open={Boolean(viewTicket)}
        onClose={() => setViewTicket(null)}
        title={viewTicket ? `${viewTicket.id} — Ticket Summary` : 'Ticket Summary'}
        size="md"
        footer={
          <Button variant="secondary" onClick={() => setViewTicket(null)}>
            Close
          </Button>
        }
      >
        {viewTicket && (
          <div className="ticket-profile-description-stack">
            <div className="wrap-row">
              <Badge tone={getCustomerStatusMeta(viewTicket.status).tone} dot>
                {getCustomerStatusMeta(viewTicket.status).label}
              </Badge>
              {viewTicket.department && <Badge tone="slate">{viewTicket.department}</Badge>}
              {viewTicket.category && <Badge tone="slate">{viewTicket.category}</Badge>}
            </div>
            <div className="text-semibold-strong">{viewTicket.title}</div>
            <div className="text-small-muted">
              Created {formatDateTime(viewTicket.createdAt)}
            </div>
            {viewTicket.description && (
              <p className="ticket-profile-description-text">
                {viewTicket.description}
              </p>
            )}
          </div>
        )}
      </Modal>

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
