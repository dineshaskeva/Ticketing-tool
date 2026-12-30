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
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import {
  INTERNAL_CATEGORIES,
  INTERNAL_PRIORITIES,
  INTERNAL_SOURCES,
  INTERNAL_STATUSES,
  useInternalSupportStore,
} from '@/store/internalSupportStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'

const PAGE_SIZE = 6

const PRIORITY_TONE = {
  Critical: 'rose',
  High: 'amber',
  Medium: 'sky',
  Low: 'emerald',
}

export default function InternalTicketsPage({ scope = 'all' }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useInternalSupportStore((s) => s.tickets)
  const customers = useInternalSupportStore((s) => s.customers)
  const products = useInternalSupportStore((s) => s.products)
  const messages = useInternalSupportStore((s) => s.messages)
  const auditEvents = useInternalSupportStore((s) => s.auditEvents)
  const createTicket = useInternalSupportStore((s) => s.createTicket)
  const assignTicket = useInternalSupportStore((s) => s.assignTicket)
  const transitionTicket = useInternalSupportStore((s) => s.transitionTicket)
  const addMessage = useInternalSupportStore((s) => s.addMessage)
  const requestL2Escalation = useInternalSupportStore((s) => s.requestL2Escalation)
  const returnFromL2ToL1 = useInternalSupportStore((s) => s.returnFromL2ToL1)
  const users = useUserStore((s) => s.users)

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
    const res = createTicket(form, currentUser)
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
    addMessage(activeTicket.id, { body: replyBody, isInternal: isInternalNote }, currentUser)
    setReplyBody('')
  }

  const handleRequestEscalation = (e) => {
    e.preventDefault()
    if (!activeTicket) return
    setEscError('')
    const res = requestL2Escalation(activeTicket.id, { reason: escReason, diagnostics: escDiagnostics }, currentUser)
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
    const res = returnFromL2ToL1(activeTicket.id, returnL1Id || l1Agents[0]?.id, returnRemarks, currentUser)
    if (!res.ok) {
      setReturnError(res.error)
      return
    }
    setReturnRemarks('')
    setReturnOpen(false)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {scope === 'mine'
              ? 'My Assigned Tickets'
              : scope === 'queue_l1'
              ? 'L1 Ticket Queue'
              : scope === 'queue_l2'
              ? 'L2 Technical Queue'
              : 'All Internal Product Tickets'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ASKEVA internal products &amp; websites support workflow
          </p>
        </div>

        {(isManager || isL1) && (
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
            Create Internal Ticket
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Search ID, subject, or customer..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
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
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
        >
          <option value="All">All Priorities</option>
          {INTERNAL_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Subject &amp; Product</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Assignee</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">
                    No internal tickets match your filters.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => {
                  const cust = customers.find((c) => c.id === tk.customerId)
                  const prod = products.find((p) => p.id === tk.productId)
                  const assignee = users.find((u) => u.id === tk.assigneeId)
                  return (
                    <tr key={tk.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-semibold text-brand-700 whitespace-nowrap">{tk.id}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{tk.subject}</div>
                        <div className="text-slate-500">{prod?.name || 'ASKEVA Product'} · {tk.category}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800">{cust?.name || '—'}</div>
                        <div className="text-slate-500">{cust?.companyName || ''}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{tk.source}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={PRIORITY_TONE[tk.priority] || 'slate'}>{tk.priority}</Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {assignee ? `${assignee.name} (${assignee.tier || 'Mgr'})` : 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={tk.status === 'Resolved' || tk.status === 'Closed' ? 'emerald' : 'sky'}>
                          {tk.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Eye className="w-3.5 h-3.5" />}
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

        <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Showing {paged.length} of {filtered.length} ticket(s)</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="font-medium text-slate-700">Page {safePage} of {totalPages}</span>
            <Button variant="secondary" size="sm" disabled={safePage >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Create Internal Ticket Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Internal Product Ticket" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          {createError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{createError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
          <div className="flex justify-end gap-2">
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
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <Badge tone={PRIORITY_TONE[activeTicket.priority]}>{activeTicket.priority}</Badge>
                <Badge tone="emerald">{activeTicket.status}</Badge>
              </div>
              <p className="text-slate-700 pt-1">{activeTicket.description || '—'}</p>
            </div>

            {/* Status & Assignment */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Status"
                value={activeTicket.status}
                onChange={(e) => transitionTicket(activeTicket.id, e.target.value, currentUser)}
                options={INTERNAL_STATUSES.map((s) => ({ value: s, label: s }))}
              />
              {isManager && (
                <div className="space-y-1.5">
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
                    leftIcon={<UserCheck className="w-3.5 h-3.5" />}
                    onClick={() => assignId && assignTicket(activeTicket.id, assignId, currentUser)}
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
                leftIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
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
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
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
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-semibold text-slate-800">Conversation &amp; Internal Notes</div>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {messages
                  .filter((m) => m.ticketId === activeTicket.id)
                  .map((m) => (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-xl border ${
                        m.isInternal ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex justify-between font-semibold">
                        <span>{m.senderName}</span>
                        {m.isInternal && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-amber-700">
                            <Lock className="w-3 h-3" /> Internal Note
                          </span>
                        )}
                      </div>
                      <div className="text-slate-700 mt-0.5">{m.body}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{formatRelativeTime(m.createdAt)}</div>
                    </div>
                  ))}
              </div>
              <form onSubmit={handleReply} className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Internal note (not visible to customer)</span>
                </label>
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write reply or internal note..."
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
                  {isInternalNote ? 'Save Note' : 'Send Reply'}
                </Button>
              </form>
            </div>

            {/* Activity History */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="font-semibold text-slate-800">Activity History</div>
              {auditEvents
                .filter((a) => a.ticketId === activeTicket.id)
                .map((a) => (
                  <div key={a.id} className="text-[11px] text-slate-600">
                    • <strong>{a.actorName}</strong>: {a.action} ({formatRelativeTime(a.createdAt)})
                  </div>
                ))}
            </div>
          </div>
        )}
      </Drawer>

      {/* L1 -> L2 Escalation Request Modal */}
      <Modal open={escOpen} onClose={() => setEscOpen(false)} title="Request L2 Assistance">
        <form onSubmit={handleRequestEscalation} className="space-y-4">
          {escError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{escError}</div>}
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEscOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit Escalation Request</Button>
          </div>
        </form>
      </Modal>

      {/* L2 -> L1 Return Modal */}
      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Return Ticket to L1">
        <form onSubmit={handleReturnToL1} className="space-y-4">
          {returnError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{returnError}</div>}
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
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setReturnOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Return to L1</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
