import { useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Eye,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Send,
  UserCheck,
} from 'lucide-react'
import {
  Badge,
  Button,
  Drawer,
  FileDropzone,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  addMessage,
  assignTicket,
  createTicket,
  requestL2Escalation,
  returnFromL2ToL1,
  transitionTicket,
} from '@/redux/slices/internalSupportSlice'
import { getInternalCategories, getInternalPriorities, getInternalSources, getInternalStatuses } from '@/utils/entities/internalSupportUtils'
import { formatRelativeTime } from '@/utils/helpers/formatters'

const INTERNAL_CATEGORIES = getInternalCategories()
const INTERNAL_PRIORITIES = getInternalPriorities()
const INTERNAL_SOURCES = getInternalSources()
const INTERNAL_STATUSES = getInternalStatuses()

const PAGE_SIZE = 6

const PRIORITY_TONE = {
  Critical: 'rose',
  High: 'amber',
  Medium: 'sky',
  Low: 'emerald',
}

export default function InternalTicketsPage({ scope = 'all' }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.internalSupport.tickets)
  const customers = useSelector((s) => s.internalSupport.customers)
  const products = useSelector((s) => s.internalSupport.products)
  const messages = useSelector((s) => s.internalSupport.messages)
  const auditEvents = useSelector((s) => s.internalSupport.auditEvents)
  const users = useSelector((s) => s.users.users)

  const role = currentUser?.role
  const isManager = ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT'].includes(role)
  const isL1 = role === 'INTERNAL_SUPPORT_L1'
  const isL2 = role === 'INTERNAL_SUPPORT_L2'

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [page, setPage] = useState(1)

  const [createOpen, setCreateOpen] = useState(false)
  const [createError, setCreateError] = useState('')
  const [form, setForm] = useState({
    customerId: customers[0]?.id || '',
    productId: products[0]?.id || '',
    subject: '',
    description: '',
    category: INTERNAL_CATEGORIES[0],
    priority: 'Medium',
    source: 'Website',
    assigneeId: '',
    attachments: [],
  })

  const [activeTicketId, setActiveTicketId] = useState(null)
  const [replyBody, setReplyBody] = useState('')
  const [isInternalNote, setIsInternalNote] = useState(false)
  const [assignId, setAssignId] = useState('')

  // L1 -> L2 Escalation modal
  const [escOpen, setEscOpen] = useState(false)
  const [escReason, setEscReason] = useState('')
  const [escDiagnostics, setEscDiagnostics] = useState('')
  const [escError, setEscError] = useState('')

  // L2 -> L1 Return modal
  const [returnOpen, setReturnOpen] = useState(false)
  const [returnL1Id, setReturnL1Id] = useState('')
  const [returnRemarks, setReturnRemarks] = useState('')
  const [returnError, setReturnError] = useState('')

  const l1Agents = useMemo(
    () => users.filter((u) => u.role === 'INTERNAL_SUPPORT_L1' && u.status === 'active'),
    [users]
  )
  const l2Agents = useMemo(
    () => users.filter((u) => u.role === 'INTERNAL_SUPPORT_L2' && u.status === 'active'),
    [users]
  )
  const allAgents = useMemo(() => [...l1Agents, ...l2Agents], [l1Agents, l2Agents])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((tk) => {
      if (scope === 'mine' && tk.assigneeId !== currentUser?.id) return false
      if (scope === 'queue_l1' && tk.assigneeId && tk.assigneeRole !== 'INTERNAL_SUPPORT_L1') return false
      if (scope === 'queue_l2' && tk.assigneeRole !== 'INTERNAL_SUPPORT_L2') return false
      if (statusFilter !== 'All' && tk.status !== statusFilter) return false
      if (priorityFilter !== 'All' && tk.priority !== priorityFilter) return false
      if (!q) return true
      const cust = customers.find((c) => c.id === tk.customerId)
      return (
        tk.id.toLowerCase().includes(q) ||
        tk.subject.toLowerCase().includes(q) ||
        (cust?.name || '').toLowerCase().includes(q)
      )
    })
  }, [tickets, scope, currentUser, statusFilter, priorityFilter, search, customers])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const activeTicket = useMemo(
    () => tickets.find((t) => t.id === activeTicketId) || null,
    [tickets, activeTicketId]
  )

  const handleCreate = (e) => {
    e.preventDefault()
    setCreateError('')
    const res = dispatch(createTicket(form, currentUser))
    if (!res.ok) {
      setCreateError(res.error)
      return
    }
    setForm((prev) => ({ ...prev, subject: '', description: '', attachments: [] }))
    setCreateOpen(false)
  }

  const handleReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyBody.trim()) return
    dispatch(addMessage(activeTicket.id, { body: replyBody, isInternal: isInternalNote }, currentUser))
    setReplyBody('')
  }

  const handleRequestEscalation = (e) => {
    e.preventDefault()
    if (!activeTicket) return
    setEscError('')
    const res = dispatch(requestL2Escalation(activeTicket.id, { reason: escReason, diagnostics: escDiagnostics }, currentUser))
    if (!res.ok) {
      setEscError(res.error)
      return
    }
    setEscReason('')
    setEscDiagnostics('')
    setEscOpen(false)
  }

  const handleReturnToL1 = (e) => {
    e.preventDefault()
    if (!activeTicket) return
    setReturnError('')
    const res = dispatch(returnFromL2ToL1(activeTicket.id, returnL1Id || l1Agents[0]?.id, returnRemarks, currentUser))
    if (!res.ok) {
      setReturnError(res.error)
      return
    }
    setReturnRemarks('')
    setReturnOpen(false)
  }

  return (
    <div className="stack-lg">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            {scope === 'mine'
              ? 'My Assigned Tickets'
              : scope === 'queue_l1'
              ? 'L1 Ticket Queue'
              : scope === 'queue_l2'
              ? 'L2 Technical Queue'
              : 'All Internal Product Tickets'}
          </h1>
          <p className="text-body text-muted mt-0-5">
            ASKEVA internal products &amp; websites support workflow
          </p>
        </div>

        {(isManager || isL1) && (
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setCreateOpen(true)}>
            Create Internal Ticket
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="row toolbar-box gap-3 wrap">
        <div className="fill-space anchor search-box">
          <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search ID, subject, or customer..."
            className="input input-sm full-width-pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="input input-sm"
        >
          <option value="All">All Statuses</option>
          {INTERNAL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value)
            setPage(1)
          }}
          className="input input-sm"
        >
          <option value="All">All Priorities</option>
          {INTERNAL_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="table-card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">ID</th>
                <th className="data-cell">Subject &amp; Product</th>
                <th className="data-cell">Customer</th>
                <th className="data-cell">Source</th>
                <th className="data-cell">Priority</th>
                <th className="data-cell">Assignee</th>
                <th className="data-cell">Status</th>
                <th className="text-right data-cell">Action</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center-muted pt-10-pb-10">
                    No internal tickets match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => {
                  const cust = customers.find((c) => c.id === tk.customerId)
                  const prod = products.find((p) => p.id === tk.productId)
                  const assignee = users.find((u) => u.id === tk.assigneeId)
                  return (
                    <tr key={tk.id} className="hover-bg-surface-muted-70 smooth">
                      <td className="nowrap text-semibold data-cell text-primary-dark">{tk.id}</td>
                      <td className="data-cell">
                        <div className="text-semibold text-strong-2">{tk.subject}</div>
                        <div className="text-muted">{prod?.name || 'ASKEVA Product'} · {tk.category}</div>
                      </td>
                      <td className="data-cell">
                        <div className="medium text-title">{cust?.name || '—'}</div>
                        <div className="text-muted">{cust?.companyName || ''}</div>
                      </td>
                      <td className="nowrap data-cell">{tk.source}</td>
                      <td className="nowrap data-cell">
                        <Badge tone={PRIORITY_TONE[tk.priority] || 'slate'}>{tk.priority}</Badge>
                      </td>
                      <td className="nowrap data-cell">
                        {assignee ? `${assignee.name} (${assignee.tier || 'Mgr'})` : 'Unassigned'}
                      </td>
                      <td className="nowrap data-cell">
                        <Badge tone={tk.status === 'Resolved' || tk.status === 'Closed' ? 'emerald' : 'sky'}>
                          {tk.status}
                        </Badge>
                      </td>
                      <td className="text-right nowrap data-cell">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Eye className="icon-sm" />}
                          onClick={() => {
                            setAssignId(tk.assigneeId || allAgents[0]?.id || '')
                            setActiveTicketId(tk.id)
                          }}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="row text-small text-muted between p-3x5 table-footer">
          <span>Showing {paged.length} of {filtered.length} ticket(s)</span>
          <div className="row gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="medium text-body-2">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Create Internal Ticket Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Internal Product Ticket" size="lg">
        <form onSubmit={handleCreate} className="stack-md">
          {createError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{createError}</div>}
          <div className="grid-1 gap-3 form-grid">
            <Select
              label="Customer"
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              options={customers.map((c) => ({ value: c.id, label: `${c.name} (${c.companyName || c.email})` }))}
            />
            <Select
              label="Product / Website"
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              options={products.map((p) => ({ value: p.id, label: p.name }))}
            />
          </div>
          <Input
            label="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            required
          />
          <Textarea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
          />
          <div className="grid-1 gap-3 three-column-grid-tight">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              options={INTERNAL_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              options={INTERNAL_PRIORITIES.map((p) => ({ value: p, label: p }))}
            />
            <Select
              label="Source"
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              options={INTERNAL_SOURCES.map((s) => ({ value: s, label: s }))}
            />
          </div>
          {isManager && (
            <Select
              label="Assign Agent (Optional)"
              value={form.assigneeId}
              onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}
              options={[
                { value: '', label: 'Unassigned (Queue)' },
                ...allAgents.map((a) => ({
                  value: a.id,
                  label: `${a.name} (${a.role === 'INTERNAL_SUPPORT_L1' ? 'L1' : 'L2'})`,
                })),
              ]}
            />
          )}
          <FileDropzone
            files={form.attachments}
            onChange={(files) => setForm({ ...form, attachments: files })}
            label="Attachments"
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Create Ticket
            </Button>
          </div>
        </form>
      </Modal>

      {/* Ticket Detail Drawer */}
      <Drawer
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicketId(null)}
        title={activeTicket ? `${activeTicket.id} — ${activeTicket.subject}` : ''}
      >
        {activeTicket && (
          <div className="stack-md text-small">
            <div className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div className="row between">
                <Badge tone={PRIORITY_TONE[activeTicket.priority]}>{activeTicket.priority}</Badge>
                <Badge tone="emerald">{activeTicket.status}</Badge>
              </div>
              <p className="text-body-2 pad-top">{activeTicket.description || '—'}</p>
            </div>

            {/* Status & Assignment */}
            <div className="grid-1 gap-3 form-grid">
              <Select
                label="Status"
                value={activeTicket.status}
                onChange={(e) => dispatch(transitionTicket(activeTicket.id, e.target.value, currentUser))}
                options={INTERNAL_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              {isManager && (
                <div className="field-stack">
                  <Select
                    label="Assign L1 / L2 Agent"
                    value={assignId}
                    onChange={(e) => setAssignId(e.target.value)}
                    options={allAgents.map((a) => ({
                      value: a.id,
                      label: `${a.name} (${a.role === 'INTERNAL_SUPPORT_L1' ? 'L1' : 'L2'})`,
                    }))}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<UserCheck className="icon-sm" />}
                    onClick={() => assignId && dispatch(assignTicket(activeTicket.id, assignId, currentUser))}
                  >
                    Assign
                  </Button>
                </div>
              )}
            </div>

            {/* Role-specific Escalation / Return Actions */}
            {isL1 && (
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<ArrowUpRight className="icon-sm" />}
                onClick={() => {
                  setEscError('')
                  setEscOpen(true)
                }}
              >
                Request L2 Assistance (Manager Approval)
              </Button>
            )}

            {isL2 && (
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<RotateCcw className="icon-sm" />}
                onClick={() => {
                  setReturnError('')
                  setReturnL1Id(l1Agents[0]?.id || '')
                  setReturnOpen(true)
                }}
              >
                Return to L1 with Remarks
              </Button>
            )}

            {/* Conversation */}
            <div className="stack-xs pt-2-border-top-light">
              <div className="text-semibold-title">Conversation &amp; Internal Notes</div>
              <div className="stack-xs overflow-y-auto internal-tickets-stack">
                {messages
                  .filter((m) => m.ticketId === activeTicket.id)
                  .map((m) => (
                    <div
                      key={m.id}
                      className={`internal-tickets-internal-panel ${
                        m.isInternal ? 'notice-warning' : 'internal-tickets-internal-panel-not-internal'
                      }`}
                    >
                      <div className="between text-semibold flex">
                        <span>{m.senderName}</span>
                        {m.isInternal && (
                          <span className="inline-row text-10px gap-1-warning-700">
                            <Lock className="icon-xs" /> Internal Note
                          </span>
                        )}
                      </div>
                      <div className="mt-0-5 text-body-2">{m.body}</div>
                      <div className="text-faint text-10px mt-1">{formatRelativeTime(m.createdAt)}</div>
                    </div>
                  ))}
              </div>
              <form onSubmit={handleReply} className="stack-xs pad-top">
                <label className="row text-small clickable text-body-2 gap-2">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="border-gray-300 rounded-1"
                  />
                  <span>Internal note (not visible to customer)</span>
                </label>
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write reply or internal note..."
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="icon-sm" />}>
                  {isInternalNote ? 'Save Note' : 'Send Reply'}
                </Button>
              </form>
            </div>

            {/* Activity History */}
            <div className="field-stack pt-2-border-top-light">
              <div className="text-semibold-title">Activity History</div>
              {auditEvents
                .filter((a) => a.ticketId === activeTicket.id)
                .map((a) => (
                  <div key={a.id} className="text-11px text-secondary">
                    • <strong>{a.actorName}</strong>: {a.action} ({formatRelativeTime(a.createdAt)})
                  </div>
                ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* L1 -> L2 Escalation Request Modal */}
      <Modal open={escOpen} onClose={() => setEscOpen(false)} title="Request L2 Assistance">
        <form onSubmit={handleRequestEscalation} className="stack-md">
          {escError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{escError}</div>}
          <Textarea
            label="Mandatory Escalation Reason"
            value={escReason}
            onChange={(e) => setEscReason(e.target.value)}
            placeholder="Why does this ticket require L2 technical investigation?"
            rows={2}
            required
          />
          <Textarea
            label="Mandatory Diagnostics / Findings"
            value={escDiagnostics}
            onChange={(e) => setEscDiagnostics(e.target.value)}
            placeholder="Steps already tried, logs, or reproduction details..."
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setEscOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit Escalation Request</Button>
          </div>
        </form>
      </Modal>

      {/* L2 -> L1 Return Modal */}
      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Return Ticket to L1">
        <form onSubmit={handleReturnToL1} className="stack-md">
          {returnError && <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{returnError}</div>}
          <Select
            label="Select L1 Agent"
            value={returnL1Id}
            onChange={(e) => setReturnL1Id(e.target.value)}
            options={l1Agents.map((a) => ({ value: a.id, label: a.name }))}
          />
          <Textarea
            label="Mandatory Return Remarks"
            value={returnRemarks}
            onChange={(e) => setReturnRemarks(e.target.value)}
            placeholder="Technical findings and next steps for L1..."
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setReturnOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Return to L1</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
