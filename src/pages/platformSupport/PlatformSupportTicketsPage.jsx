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
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Platform Support <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">{historyOnly ? 'Ticket History' : 'My Tickets'}</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          {historyOnly ? 'Resolved Ticket History' : 'ASKEVA Software Support Tickets'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {historyOnly
            ? 'Archive of resolved Business Owner platform support enquiries'
            : 'Reply to Business Owners, add internal notes, update status/priority, and resolve tickets'}
        </p>
      </div>

      {/* Filter Bar */}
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
            placeholder="Search ID, business, owner, or subject..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
        <select
          value={scopeFilter}
          onChange={(e) => {
            setScopeFilter(e.target.value)
            setPage(1)
          }}
          className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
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
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="All">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Ticket ID</th>
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Subject</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Assigned</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No ASKEVA platform support tickets found.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => (
                  <tr key={tk.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-brand-700 whitespace-nowrap">{tk.id}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{tk.business}</div>
                      <div className="text-slate-500">{tk.requestedBy}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{tk.subject}</div>
                      <div className="text-slate-500">{tk.createdAt}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                        {tk.priority}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-700">{tk.assignedEmployee || 'Unassigned'}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                        {tk.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Eye className="w-3.5 h-3.5" />}
                        onClick={() => setActiveTicketId(tk.id)}
                      >
                        Open
                      </Button>
                      {tk.status !== 'Resolved' && (
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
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

      {/* Ticket Detail Drawer */}
      <Drawer
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicketId(null)}
        title={activeTicket ? `${activeTicket.id} — ${activeTicket.business}` : ''}
      >
        {activeTicket && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-semibold text-slate-900 text-sm">{activeTicket.subject}</div>
              <div className="text-slate-600">{activeTicket.description || '—'}</div>
              <div className="text-slate-500">Business Owner: <strong>{activeTicket.requestedBy}</strong></div>
            </div>

            <div className="grid grid-cols-2 gap-3">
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

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-semibold text-slate-800">Conversation &amp; Internal Notes</div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(activeTicket.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl border ${
                      m.isInternal ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>{m.sender}</span>
                      {m.isInternal && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-700">
                          <Lock className="w-3 h-3" /> Internal Note
                        </span>
                      )}
                    </div>
                    <div className="text-slate-700 mt-0.5">{m.body}</div>
                    <div className="text-[10px] text-slate-400 mt-1">{m.createdAt}</div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="space-y-2 pt-2">
                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isInternalNote}
                    onChange={(e) => setIsInternalNote(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Add as internal note (hidden from Business Owner)</span>
                </label>
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder={isInternalNote ? 'Write an internal note...' : 'Reply to Business Owner...'}
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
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
