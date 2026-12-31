import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  Eye,
  MoreVertical,
  Search,
  Send,
  UserPlus,
} from 'lucide-react'
import {
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  Dropdown,
  Select,
  Textarea,
} from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'

const PAGE_SIZE = 6

export default function SupportManagementPage() {
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const supportEmployees = usePlatformStore((s) => s.supportEmployees)
  const assignSupportEmployee = usePlatformStore((s) => s.assignSupportEmployee)
  const updateSupportTicketStatus = usePlatformStore((s) => s.updateSupportTicketStatus)
  const addSupportTicketReply = usePlatformStore((s) => s.addSupportTicketReply)
  const resolveSupportTicket = usePlatformStore((s) => s.resolveSupportTicket)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [activeTicketId, setActiveTicketId] = useState(null)
  const [replyBody, setReplyBody] = useState('')
  const [assignEmpId, setAssignEmpId] = useState('')
  const [resolveTarget, setResolveTarget] = useState(null)

  const activeTicket = useMemo(
    () => supportTickets.find((t) => t.id === activeTicketId) || null,
    [supportTickets, activeTicketId]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return supportTickets.filter((t) => {
      if (statusFilter !== 'All' && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.business.toLowerCase().includes(q) ||
        t.requestedBy.toLowerCase().includes(q)
      )
    })
  }, [supportTickets, search, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const activeEmployees = useMemo(
    () => (supportEmployees || []).filter((e) => e.status === 'active'),
    [supportEmployees]
  )

  const handleReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyBody.trim()) return
    addSupportTicketReply(activeTicket.id, replyBody)
    setReplyBody('')
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="stat-label">
          Super Admin <span className="dot-separator">/</span> Platform Support{' '}
          <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">ASKEVA Platform Support</span>
        </div>
        <h1 className="page-title">
          ASKEVA Platform Support
        </h1>
        <p className="page-subtitle">
          Software support tickets raised by Business Owners for the ASKEVA Ticketing Tool platform
        </p>
      </div>

      {/* Filter Bar */}
      <div className="toolbar">
        <div className="search-box">
          <Search className="search-icon" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search ticket ID, business, owner, or subject..."
            className="search-input"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">ID</th>
                <th className="data-cell">Business &amp; Owner</th>
                <th className="data-cell">Subject &amp; Category</th>
                <th className="data-cell">Priority</th>
                <th className="data-cell">Assigned Employee</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No platform support tickets found.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => (
                  <tr key={tk.id} className="data-row">
                    <td className="data-cell-nowrap-strong-primary-dark">{tk.id}</td>
                    <td className="data-cell">
                      <div className="text-semibold-strong">{tk.business}</div>
                      <div className="text-muted">{tk.requestedBy} · {tk.createdAt}</div>
                    </td>
                    <td className="data-cell">
                      <div className="text-medium-weight-strong">{tk.subject}</div>
                      <div className="text-muted">{tk.category || 'Platform Software'}</div>
                    </td>
                    <td className="data-cell-nowrap">
                      <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                        {tk.priority}
                      </Badge>
                    </td>
                    <td className="support-management-assigned-employee-table-cell">
                      {tk.assignedEmployee || 'Unassigned'}
                    </td>
                    <td className="data-cell-nowrap">
                      <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                        {tk.status}
                      </Badge>
                    </td>
                    <td className="data-cell-right-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="icon-button"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Ticket & Conversation',
                            icon: <Eye className="icon-md" />,
                            onClick: () => {
                              setAssignEmpId(tk.assignedEmployeeId || activeEmployees[0]?.id || '')
                              setActiveTicketId(tk.id)
                            },
                          },
                          tk.status !== 'Resolved' && {
                            label: 'Mark Resolved',
                            icon: <CheckCircle2 className="icon-md" />,
                            onClick: () => setResolveTarget(tk),
                          },
                        ].filter(Boolean)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {paged.length} of {filtered.length} ticket(s)</span>
          <div className="row">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-medium-weight-body">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Ticket Detail & Conversation Drawer */}
      <Drawer
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicketId(null)}
        title={activeTicket ? `${activeTicket.id} — ${activeTicket.business}` : ''}
      >
        {activeTicket && (
          <div className="form-stack">
            <div className="info-panel-stack">
              <div className="card-title-soft">{activeTicket.subject}</div>
              <div className="text-secondary">{activeTicket.description || '—'}</div>
              <div className="support-management-owner-text">
                Owner: <strong>{activeTicket.requestedBy}</strong> · Created: {activeTicket.createdAt}
              </div>
            </div>

            <div className="support-management-assign-employee-card">
              <div className="support-management-grid">
                <Select
                  label="Assign Platform Support Employee"
                  value={assignEmpId}
                  onChange={(e) => setAssignEmpId(e.target.value)}
                  options={activeEmployees.map((emp) => ({
                    value: emp.id,
                    label: `${emp.name} (${emp.roleTitle})`,
                  }))}
                />
                <Select
                  label="Update Status"
                  value={activeTicket.status}
                  onChange={(e) => updateSupportTicketStatus(activeTicket.id, e.target.value)}
                  options={[
                    { value: 'Open', label: 'Open' },
                    { value: 'In Progress', label: 'In Progress' },
                    { value: 'Resolved', label: 'Resolved' },
                  ]}
                />
              </div>
              <div className="support-management-assign-employee-row">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<UserPlus className="icon-sm" />}
                  onClick={() => assignEmpId && assignSupportEmployee(activeTicket.id, assignEmpId)}
                >
                  Assign Employee
                </Button>
              </div>
            </div>

            <div className="divided-stack">
              <div className="text-semibold-title">Conversation</div>
              <div className="support-management-stack">
                {(activeTicket.messages || []).map((m) => (
                  <div key={m.id} className="support-management-sender-panel">
                    <div className="text-semibold-strong">{m.sender}</div>
                    <div className="text-body-spaced">{m.body}</div>
                    <div className="text-micro-faint-spaced">{m.createdAt}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="support-management-send-reply-notify-form">
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply to the Business Owner..."
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="icon-sm" />}>
                  Send Reply &amp; Notify Owner
                </Button>
              </form>
            </div>
          </div>
        )}
      </Drawer>

      {/* Resolve Confirmation */}
      <ConfirmDialog
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        onConfirm={() => {
          if (resolveTarget) resolveSupportTicket(resolveTarget.id)
          setResolveTarget(null)
        }}
        title={`Resolve ${resolveTarget?.id}?`}
        description="This marks the ASKEVA platform support ticket as Resolved."
        confirmLabel="Resolve Ticket"
        variant="primary"
      />
    </div>
  )
}
