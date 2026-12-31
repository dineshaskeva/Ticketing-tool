import { useMemo, useState } from 'react'
import { CheckCircle2, Eye, Lock, Search, Send } from 'lucide-react'
import {
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Drawer,
  Form,
  Input,
  Select,
  Table,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  addSupportTicketReply,
  resolveSupportTicket,
  updateSupportTicketPriority,
  updateSupportTicketStatus,
} from '@/redux/slices/platformSlice'

const PAGE_SIZE = 6

export default function SupportTicketsPage({ historyOnly = false }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const supportTickets = useSelector((s) => s.platform.supportTickets)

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
    dispatch(addSupportTicketReply(
      activeTicket.id,
      replyBody,
      `${currentUser?.name || 'Platform Support'} (ASKEVA Support)`,
      isInternalNote
    ))
    setReplyBody('')
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Platform Support <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">{historyOnly ? 'Ticket History' : 'My Tickets'}</span>
        </div>
        <h1 className="page-title">
          {historyOnly ? 'Resolved Ticket History' : 'ASKEVA Software Support Tickets'}
        </h1>
        <p className="text-body text-muted mt-0-5">
          {historyOnly
            ? 'Archive of resolved Business Owner platform support enquiries'
            : 'Reply to Business Owners, add internal notes, update status/priority, and resolve tickets'}
        </p>
      </div>

      {/* Filter Bar */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <Input
            bare
            size="small"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search ID, business, owner, or subject..."
            className="full-width-pl-9"
          />
        </div>
        <Select
          bare
          size="small"
          value={scopeFilter}
          onChange={(e) => {
            setScopeFilter(e.target.value)
            setPage(1)
          }}
        >
          <option value="all">All Platform Tickets</option>
          <option value="mine">Assigned to Me</option>
        </Select>
        {!historyOnly && (
          <Select
            bare
            size="small"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </Select>
        )}
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <Table
            columns={[
              {
                key: 'ticket_id',
                label: 'Ticket ID',
                headerClassName: 'data-cell',
                className: 'nowrap text-semibold data-cell text-primary-dark',
                render: (tk) => tk.id,
              },
              {
                key: 'business_owner',
                label: <>Business &amp; Owner</>,
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (tk) => (
                  <><div className="text-semibold text-strong-2">{tk.business}</div>
                  <div className="text-muted">{tk.requestedBy}</div></>
                ),
              },
              {
                key: 'subject',
                label: 'Subject',
                headerClassName: 'data-cell',
                className: 'data-cell',
                render: (tk) => (
                  <><div className="text-medium-weight-strong">{tk.subject}</div>
                  <div className="text-muted">{tk.createdAt}</div></>
                ),
              },
              {
                key: 'priority',
                label: 'Priority',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (tk) => (
                  <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                    {tk.priority}
                  </Badge>
                ),
              },
              {
                key: 'assigned',
                label: 'Assigned',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell text-body-2',
                render: (tk) => tk.assignedEmployee || 'Unassigned',
              },
              {
                key: 'status',
                label: 'Status',
                headerClassName: 'data-cell',
                className: 'nowrap data-cell',
                render: (tk) => (
                  <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                    {tk.status}
                  </Badge>
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                headerClassName: 'text-right data-cell',
                className: 'text-right nowrap data-cell platform-support-tickets-open-table-cell',
                render: (tk) => (
                  <><Button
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
                  )}</>
                ),
              },
            ]}
            data={paged}
            rowKey="id"
            emptyText="No ASKEVA platform support tickets found."
            headerRowClassName="text-small-semibold-body-2 askeva-table-head"
            className="text-small"
          />
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} ticket(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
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
          <div className="stack-md text-small">
            <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div className="card-title-soft">{activeTicket.subject}</div>
              <div className="text-secondary">{activeTicket.description || '—'}</div>
              <div className="text-muted">Business Owner: <strong>{activeTicket.requestedBy}</strong></div>
            </div>

            <div className="half-grid">
              <Select
                label="Priority"
                value={activeTicket.priority}
                onChange={(e) => dispatch(updateSupportTicketPriority(activeTicket.id, e.target.value))}
                options={[
                  { value: 'HIGH', label: 'HIGH' },
                  { value: 'MEDIUM', label: 'MEDIUM' },
                  { value: 'LOW', label: 'LOW' },
                ]}
              />
              <Select
                label="Status"
                value={activeTicket.status}
                onChange={(e) => dispatch(updateSupportTicketStatus(activeTicket.id, e.target.value))}
                options={[
                  { value: 'Open', label: 'Open' },
                  { value: 'In Progress', label: 'In Progress' },
                  { value: 'Resolved', label: 'Resolved' },
                ]}
              />
            </div>

            <div className="stack-xs pt-2-border-top-light">
              <div className="text-semibold-title">Conversation &amp; Internal Notes</div>
              <div className="stack-xs overflow-y-auto max-h-56">
                {(activeTicket.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`platform-support-tickets-internal-panel ${
                      m.isInternal ? 'notice-warning' : 'platform-support-tickets-internal-panel-not-internal'
                    }`}
                  >
                    <div className="row between text-semibold text-strong-2">
                      <span>{m.sender}</span>
                      {m.isInternal && (
                        <span className="inline-row text-10px gap-1-warning-700">
                          <Lock className="icon-xs" /> Internal Note
                        </span>
                      )}
                    </div>
                    <div className="mt-0-5 text-body-2">{m.body}</div>
                    <div className="text-faint text-10px mt-1">{m.createdAt}</div>
                  </div>
                ))}
              </div>

              <Form onSubmit={handleReply} className="stack-xs pt-2">
                <Checkbox
                  className="text-small text-body-2"
                  checked={isInternalNote}
                  onChange={setIsInternalNote}
                >
                  Add as internal note (hidden from Business Owner)
                </Checkbox>
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={isInternalNote ? 'Write an internal note...' : 'Reply to Business Owner...'}
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="icon-sm" />}>
                  {isInternalNote ? 'Save Internal Note' : 'Send Reply & Notify Owner'}
                </Button>
              </Form>
            </div>
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        onConfirm={() => {
          if (resolveTarget) dispatch(resolveSupportTicket(resolveTarget.id))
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
