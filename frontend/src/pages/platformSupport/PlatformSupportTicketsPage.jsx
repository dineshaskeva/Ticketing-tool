import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, Lock, Search, Send } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Drawer, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'

const PAGE_SIZE = 6

export default function PlatformSupportTicketsPage({ historyOnly = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const updateSupportTicketStatus = usePlatformStore((s) => s.updateSupportTicketStatus)
  const updateSupportTicketPriority = usePlatformStore((s) => s.updateSupportTicketPriority)
  const addSupportTicketReply = usePlatformStore((s) => s.addSupportTicketReply)
  const resolveSupportTicket = usePlatformStore((s) => s.resolveSupportTicket)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [scopeFilter, setScopeFilter] = useState('all')
  const [page, setPage] = useState(1)

  const [activeTicketId, setActiveTicketId] = useState(null)
  const [replyBody, setReplyBody] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [resolveTarget, setResolveTarget] = useState(null)

  const activeTicket = useMemo(
    () => supportTickets.find((t) => t.id === activeTicketId) || null,
    [supportTickets, activeTicketId]
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return supportTickets.filter((tk) => {
      if (historyOnly && tk.status !== 'Resolved') return false
      if (!historyOnly && statusFilter !== 'All' && tk.status !== statusFilter) return false
      if (scopeFilter === 'mine' && tk.assignedEmployee?.toLowerCase() !== currentUser?.name?.toLowerCase()) {
        return false
      }
      if (!q) return true
      return (
        tk.id.toLowerCase().includes(q) ||
        tk.subject.toLowerCase().includes(q) ||
        tk.business.toLowerCase().includes(q) ||
        tk.requestedBy.toLowerCase().includes(q)
      )
    })
  }, [supportTickets, historyOnly, statusFilter, scopeFilter, currentUser, search])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyBody.trim()) return
    addSupportTicketReply(
      activeTicket.id,
      replyBody,
      `${currentUser?.name || 'Platform Support'} (ASKEVA Support)`,
      isInternalNote
    )
    setReplyBody('')
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="stat-label">
          Platform Support <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">{historyOnly ? 'Ticket History' : 'My Tickets'}</span>
        </div>
        <h1 className="page-title">
          {historyOnly ? 'Resolved Ticket History' : 'ASKEVA Software Support Tickets'}
        </h1>
        <p className="page-subtitle">
          {historyOnly
            ? 'Archive of resolved Business Owner platform support enquiries'
            : 'Reply to Business Owners, add internal notes, update status/priority, and resolve tickets'}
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
            placeholder="Search ID, business, owner, or subject..."
            className="search-input"
          />
        </div>
        <select
          value={scopeFilter}
          onChange={(e) => {
            setScopeFilter(e.target.value)
            setPage(1)
          }}
          className="filter-select-plain"
        >
          <option value="all">All Platform Tickets</option>
          <option value="mine">Assigned to Me</option>
        </select>
        {!historyOnly && (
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
        )}
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Ticket ID</th>
                <th className="data-cell">Business &amp; Owner</th>
                <th className="data-cell">Subject</th>
                <th className="data-cell">Priority</th>
                <th className="data-cell">Assigned</th>
                <th className="data-cell">Status</th>
                <th className="data-cell-right">Actions</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="table-empty">
                    No ASKEVA platform support tickets found.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => (
                  <tr key={tk.id} className="data-row">
                    <td className="data-cell-nowrap-strong-primary-dark">{tk.id}</td>
                    <td className="data-cell">
                      <div className="text-semibold-strong">{tk.business}</div>
                      <div className="text-muted">{tk.requestedBy}</div>
                    </td>
                    <td className="data-cell">
                      <div className="text-medium-weight-strong">{tk.subject}</div>
                      <div className="text-muted">{tk.createdAt}</div>
                    </td>
                    <td className="data-cell-nowrap">
                      <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                        {tk.priority}
                      </Badge>
                    </td>
                    <td className="platform-support-tickets-assigned-employee-table-cell">{tk.assignedEmployee || 'Unassigned'}</td>
                    <td className="data-cell-nowrap">
                      <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                        {tk.status}
                      </Badge>
                    </td>
                    <td className="platform-support-tickets-open-table-cell">
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Eye className="icon-sm" />}
                        onClick={() => setActiveTicketId(tk.id)}
                      >
                        Open
                      </Button>
                      {tk.status !== 'Resolved' && (
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckCircle2 className="icon-sm" />}
                          onClick={() => setResolveTarget(tk)}
                        >
                          Resolve
                        </Button>
                      )}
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

      {/* Ticket Detail Drawer */}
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
              <div className="text-muted">Business Owner: <strong>{activeTicket.requestedBy}</strong></div>
            </div>

            <div className="half-grid">
              <Select
                label="Priority"
                value={activeTicket.priority}
                onChange={(e) => updateSupportTicketPriority(activeTicket.id, e.target.value)}
                options={[
                  { value: 'HIGH', label: 'HIGH' },
                  { value: 'MEDIUM', label: 'MEDIUM' },
                  { value: 'LOW', label: 'LOW' },
                ]}
              />
              <Select
                label="Status"
                value={activeTicket.status}
                onChange={(e) => updateSupportTicketStatus(activeTicket.id, e.target.value)}
                options={[
                  { value: 'Open', label: 'Open' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Resolved', label: 'Resolved' },
                ]}
              />
            </div>

            <div className="divided-stack">
              <div className="text-semibold-title">Conversation &amp; Internal Notes</div>
              <div className="platform-support-tickets-stack">
                {(activeTicket.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`platform-support-tickets-internal-panel ${
                      m.isInternal ? 'notice-warning' : 'platform-support-tickets-internal-panel-not-internal'
                    }`}
                  >
                    <div className="platform-support-tickets-internal-bar">
                      <span>{m.sender}</span>
                      {m.isInternal && (
                        <span className="platform-support-tickets-internal-note-label">
                          <Lock className="icon-xs" /> Internal Note
                        </span>
                      )}
                    </div>
                    <div className="text-body-spaced">{m.body}</div>
                    <div className="text-micro-faint-spaced">{m.createdAt}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="platform-support-tickets-add-internal-note-form">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="platform-support-tickets-internal-note-input"
                  />
                  <span>Add as internal note (hidden from Business Owner)</span>
                </label>
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={isInternalNote ? 'Write an internal note...' : 'Reply to Business Owner...'}
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="icon-sm" />}>
                  {isInternalNote ? 'Save Internal Note' : 'Send Reply & Notify Owner'}
                </Button>
              </form>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        onConfirm={() => {
          if (resolveTarget) resolveSupportTicket(resolveTarget.id)
          setResolveTarget(null)
        }}
        title={`Resolve ${resolveTarget?.id}?`}
        description="Marks this software support ticket as Resolved and notifies the Business Owner."
        confirmLabel="Resolve"
        variant="primary"
      />
    </div>
  )
}
