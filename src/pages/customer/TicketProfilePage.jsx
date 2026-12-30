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
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header matching Property Profile layout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ticket Profile</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Complete history of your submitted tickets and quick actions.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
          Create Ticket
        </Button>
      </div>

      {/* Filter Bar + Export */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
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
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExport}
            disabled={filteredTickets.length === 0}
            className="shrink-0"
          >
            Export
          </Button>
        </div>

        {/* Ticket History Table (Row click does NOT navigate to Track Ticket Progress) */}
        {filteredTickets.length === 0 ? (
          <EmptyState
            icon={<Ticket className="w-6 h-6" />}
            title={myTickets.length === 0 ? 'No ticket history yet' : 'No matching tickets'}
            description={
              myTickets.length === 0
                ? 'Click Create Ticket above to log your first support request.'
                : 'Try adjusting your search or filter selections.'
            }
            action={
              <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => navigate('/customer/raise')}>
                Create Ticket
              </Button>
            }
          />
        ) : (
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-brand-700 text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-5 whitespace-nowrap">Ticket ID</th>
                    <th className="py-3.5 px-5">Subject</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Department</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Category</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
                    <th className="py-3.5 px-5 whitespace-nowrap">Created</th>
                    <th className="py-3.5 px-5 text-right whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredTickets.map((ticket) => {
                    const statusMeta = getCustomerStatusMeta(ticket.status)
                    return (
                      <tr key={ticket.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5 align-middle whitespace-nowrap">
                          <span className="font-mono text-sm font-semibold text-brand-700">
                            {ticket.id}
                          </span>
                        </td>

                        <td className="py-4 px-5 align-middle max-w-md">
                          <div className="font-semibold text-slate-900 truncate">
                            {ticket.title}
                          </div>
                          {ticket.subject && ticket.subject !== ticket.title && (
                            <div className="text-xs text-slate-500 truncate mt-0.5">
                              {ticket.subject}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-5 align-middle whitespace-nowrap text-xs font-medium text-slate-700">
                          {ticket.department || '—'}
                        </td>

                        <td className="py-4 px-5 align-middle whitespace-nowrap">
                          <Badge tone="slate">{ticket.category || 'Support'}</Badge>
                        </td>

                        <td className="py-4 px-5 align-middle whitespace-nowrap">
                          <Badge tone={statusMeta.tone} dot>
                            {statusMeta.label}
                          </Badge>
                        </td>

                        <td className="py-4 px-5 align-middle whitespace-nowrap text-xs text-slate-600">
                          {formatDate(ticket.createdAt)}
                        </td>

                        <td className="py-4 px-5 align-middle text-right whitespace-nowrap">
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
                                  key: 'details',
                                  label: 'View Summary',
                                  icon: <Eye className="w-3.5 h-3.5" />,
                                  onClick: () => setViewTicket(ticket),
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
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getCustomerStatusMeta(viewTicket.status).tone} dot>
                {getCustomerStatusMeta(viewTicket.status).label}
              </Badge>
              {viewTicket.department && <Badge tone="slate">{viewTicket.department}</Badge>}
              {viewTicket.category && <Badge tone="slate">{viewTicket.category}</Badge>}
            </div>
            <div className="font-semibold text-slate-900">{viewTicket.title}</div>
            <div className="text-xs text-slate-500">
              Created {formatDateTime(viewTicket.createdAt)}
            </div>
            {viewTicket.description && (
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 border border-slate-200 rounded-lg p-3">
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
