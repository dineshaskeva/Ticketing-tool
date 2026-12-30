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
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span> Platform Support{' '}
          <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">ASKEVA Platform Support</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          ASKEVA Platform Support
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Software support tickets raised by Business Owners for the ASKEVA Ticketing Tool platform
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
            placeholder="Search ticket ID, business, owner, or subject..."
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
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Subject &amp; Category</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">Assigned Employee</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No platform support tickets found.
                  </td>
                </tr>
              ) : (
                paged.map((tk) => (
                  <tr key={tk.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-brand-700 whitespace-nowrap">{tk.id}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{tk.business}</div>
                      <div className="text-slate-500">{tk.requestedBy} · {tk.createdAt}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{tk.subject}</div>
                      <div className="text-slate-500">{tk.category || 'Platform Software'}</div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                        {tk.priority}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap font-medium text-slate-800">
                      {tk.assignedEmployee || 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge tone={tk.status === 'Resolved' ? 'emerald' : tk.status === 'In Progress' ? 'indigo' : 'amber'}>
                        {tk.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Ticket & Conversation',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => {
                              setAssignEmpId(tk.assignedEmployeeId || activeEmployees[0]?.id || '')
                              setActiveTicketId(tk.id)
                            },
                          },
                          tk.status !== 'Resolved' && {
                            label: 'Mark Resolved',
                            icon: <CheckCircle2 className="w-4 h-4" />,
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

      {/* Ticket Detail & Conversation Drawer */}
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
              <div className="text-slate-500 pt-1">
                Owner: <strong>{activeTicket.requestedBy}</strong> · Created: {activeTicket.createdAt}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-3.5 space-y-3 bg-white">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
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
              <div className="flex justify-start">
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<UserPlus className="w-3.5 h-3.5" />}
                  onClick={() => assignEmpId && assignSupportEmployee(activeTicket.id, assignEmpId)}
                >
                  Assign Employee
                </Button>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="font-semibold text-slate-800">Conversation</div>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(activeTicket.messages || []).map((m) => (
                  <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="font-semibold text-slate-900">{m.sender}</div>
                    <div className="text-slate-700 mt-0.5">{m.body}</div>
                    <div className="text-[10px] text-slate-400 mt-1">{m.createdAt}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleReply} className="space-y-2 pt-2">
                <Textarea
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Write a reply to the Business Owner..."
                  rows={2}
                />
                <Button type="submit" size="sm" leftIcon={<Send className="w-3.5 h-3.5" />}>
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
