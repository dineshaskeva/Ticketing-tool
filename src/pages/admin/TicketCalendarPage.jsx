import { useMemo, useState } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Download, Search } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, Button, Modal, PriorityBadge, StatusBadge } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'

const WEEKDAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

const STATUS_PILL_STYLES = {
  new: { label: 'New', dot: 'bg-sky-500', chip: 'bg-sky-50 text-sky-700 border-sky-200' },
  assigned: { label: 'To Do', dot: 'bg-blue-500', chip: 'bg-blue-50 text-blue-700 border-blue-200' },
  in_progress: { label: 'In Progress', dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-700 border-amber-200' },
  on_hold: { label: 'On Hold', dot: 'bg-slate-500', chip: 'bg-slate-100 text-slate-700 border-slate-200' },
  resolved: { label: 'Review', dot: 'bg-indigo-500', chip: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  closed: { label: 'Complete', dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
}

function toDateKey(d) {
  const dt = new Date(d)
  if (Number.isNaN(dt.getTime())) return ''
  const y = dt.getFullYear()
  const m = String(dt.getMonth() + 1).padStart(2, '0')
  const day = String(dt.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function TicketCalendarPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const rescheduleTicket = useTicketStore((s) => s.rescheduleTicket)
  const users = useUserStore((s) => s.users)
  const addToast = useToastStore((s) => s.addToast)

  const today = new Date()
  const [cursorDate, setCursorDate] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(today))
  const [viewMode, setViewMode] = useState('month') // month | week | day
  const [statusTab, setStatusTab] = useState('all') // all | pending | review | complete
  const [search, setSearch] = useState('')
  const [customerFilter, setCustomerFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [assigneeFilter, setAssigneeFilter] = useState('')
  const [teamFilter, setTeamFilter] = useState('')
  const [dragOverDateKey, setDragOverDateKey] = useState('')
  const [exportOpen, setExportOpen] = useState(false)
  const [exportStart, setExportStart] = useState(() => toDateKey(new Date(today.getFullYear(), today.getMonth(), 1)))
  const [exportEnd, setExportEnd] = useState(() => toDateKey(new Date(today.getFullYear(), today.getMonth() + 1, 0)))
  const [activeTicketId, setActiveTicketId] = useState(null)

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const staffAssignees = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return isAgentRole(r) || r === 'MANAGER'
      }),
    [companyUsers]
  )

  const companyTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (customerFilter && t.customerId !== customerFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false
      if (assigneeFilter && t.assigneeId !== assigneeFilter) return false
      if (teamFilter) {
        const ag = companyUsers.find((u) => u.id === t.assigneeId)
        const role = ag ? normalizeRole(ag.role, ag.tier) : ''
        if (teamFilter === 'L1' && role !== 'L1_AGENT') return false
        if (teamFilter === 'L2' && role !== 'L2_AGENT') return false
        if (teamFilter === 'MANAGER' && role !== 'MANAGER') return false
      }
      if (statusTab === 'pending' && ['resolved', 'closed'].includes(t.status)) return false
      if (statusTab === 'review' && t.status !== 'resolved') return false
      if (statusTab === 'complete' && t.status !== 'closed') return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const cust = companyUsers.find((u) => u.id === t.customerId)
        if (
          !(t.id || '').toLowerCase().includes(q) &&
          !(t.title || '').toLowerCase().includes(q) &&
          !(cust?.name || t.customerName || '').toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [tickets, currentUser?.companyId, customerFilter, priorityFilter, assigneeFilter, teamFilter, companyUsers, statusTab, search])

  const ticketsByDate = useMemo(() => {
    const map = {}
    companyTickets.forEach((t) => {
      const key = toDateKey(t.scheduledAt || t.createdAt)
      if (!key) return
      if (!map[key]) map[key] = []
      map[key].push(t)
    })
    return map
  }, [companyTickets])

  const statusCounts = useMemo(() => {
    const counts = { new: 0, assigned: 0, in_progress: 0, on_hold: 0, resolved: 0, closed: 0, overdue: 0 }
    companyTickets.forEach((t) => {
      if (counts[t.status] !== undefined) counts[t.status] += 1
      if (!['resolved', 'closed'].includes(t.status) && getSlaStatus(t).riskLevel === 'breached') {
        counts.overdue += 1
      }
    })
    return counts
  }, [companyTickets])

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear()
    const month = cursorDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const startOffset = (firstDay.getDay() + 6) % 7 // Monday-start
    const gridStart = new Date(year, month, 1 - startOffset)
    const days = []
    for (let i = 0; i < 35; i += 1) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      days.push({
        date: d,
        key: toDateKey(d),
        inMonth: d.getMonth() === month,
      })
    }
    return days
  }, [cursorDate])

  const weekDays = useMemo(() => {
    const base = new Date(selectedDateKey || toDateKey(today))
    const offset = (base.getDay() + 6) % 7
    const monday = new Date(base)
    monday.setDate(base.getDate() - offset)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      return { date: d, key: toDateKey(d), inMonth: true }
    })
  }, [selectedDateKey, today])

  const visibleCells = viewMode === 'month' ? monthDays : viewMode === 'week' ? weekDays : [{
    date: new Date(selectedDateKey || toDateKey(today)),
    key: selectedDateKey || toDateKey(today),
    inMonth: true,
  }]

  const selectedDayTickets = ticketsByDate[selectedDateKey] || []

  const customerOptions = useMemo(() => {
    const ids = Array.from(new Set(tickets.filter((t) => t.companyId === currentUser?.companyId).map((t) => t.customerId).filter(Boolean)))
    return ids.map((id) => {
      const u = companyUsers.find((usr) => usr.id === id)
      return { value: id, label: u?.name || 'Customer' }
    })
  }, [tickets, currentUser?.companyId, companyUsers])

  const handleNav = (dir) => {
    if (viewMode === 'month') {
      setCursorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1))
    } else if (viewMode === 'week') {
      const d = new Date(selectedDateKey)
      d.setDate(d.getDate() + dir * 7)
      setSelectedDateKey(toDateKey(d))
      setCursorDate(new Date(d.getFullYear(), d.getMonth(), 1))
    } else {
      const d = new Date(selectedDateKey)
      d.setDate(d.getDate() + dir)
      setSelectedDateKey(toDateKey(d))
      setCursorDate(new Date(d.getFullYear(), d.getMonth(), 1))
    }
  }

  const formattedSelected = new Date(selectedDateKey).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Tickets <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Calendar</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Calendar</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ticket activity, SLA deadlines, and date-wise support schedule
        </p>
      </div>

      {/* Single-Row Filter Toolbar (Image 2 style) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3 flex flex-wrap items-center gap-2">
        <div className="relative w-44 sm:w-48">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <select
          aria-label="Filter status"
          value={statusTab}
          onChange={(e) => setStatusTab(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="all">All Tickets</option>
          <option value="pending">Pending Tickets</option>
          <option value="review">Review</option>
          <option value="complete">Complete</option>
        </select>

        <select
          aria-label="Filter customer"
          value={customerFilter}
          onChange={(e) => setCustomerFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All customers</option>
          {customerOptions.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          aria-label="Filter assignee"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All assignees</option>
          {staffAssignees.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}{a.tier ? ` (${a.tier})` : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter team"
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All teams</option>
          <option value="L1">L1 Support</option>
          <option value="L2">L2 Support</option>
          <option value="MANAGER">Managers</option>
        </select>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Calendar Card */}
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleNav(-1)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNav(1)}
                className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date()
                  setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1))
                  setSelectedDateKey(toDateKey(now))
                }}
                className="px-3 h-8 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Today
              </button>
            </div>

            <h2 className="text-base font-bold text-slate-900">
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>

            <div className="inline-flex items-center rounded-full border border-slate-200 p-0.5 bg-slate-50">
              {['month', 'week', 'day'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer',
                    viewMode === m ? 'bg-brand-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Legend Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(STATUS_PILL_STYLES).map(([key, meta]) => (
              <span
                key={key}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-700"
              >
                <span className={cn('w-2 h-2 rounded-full', meta.dot)} />
                {meta.label} <span className="font-bold text-slate-900">{statusCounts[key]}</span>
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-rose-200 bg-rose-50/70 text-xs font-medium text-rose-700">
              <span className="w-2 h-2 rounded-full bg-rose-600" />
              Overdue SLA <span className="font-bold">{statusCounts.overdue}</span>
            </span>
          </div>

          {/* Calendar Grid */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            {viewMode !== 'day' && (
              <div className="grid grid-cols-7 askeva-table-head border-b border-slate-200">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="px-3 py-2 text-[11px] font-bold text-slate-700">
                    {day}
                  </div>
                ))}
              </div>
            )}
            <div className={cn('grid divide-x divide-y divide-slate-200', viewMode === 'day' ? 'grid-cols-1' : 'grid-cols-7')}>
              {visibleCells.map((cell) => {
                const dayTickets = ticketsByDate[cell.key] || []
                const isSelected = cell.key === selectedDateKey
                const isDragTarget = dragOverDateKey === cell.key
                return (
                  <div
                    key={cell.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedDateKey(cell.key)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedDateKey(cell.key)
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setDragOverDateKey(cell.key)
                    }}
                    onDragLeave={() => setDragOverDateKey('')}
                    onDrop={(e) => {
                      e.preventDefault()
                      setDragOverDateKey('')
                      const draggedId = e.dataTransfer.getData('text/plain')
                      if (draggedId) rescheduleTicket(draggedId, cell.key, currentUser)
                    }}
                    className={cn(
                      'min-h-[104px] p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer bg-white hover:bg-brand-50/30',
                      !cell.inMonth && 'bg-slate-50/60 text-slate-400',
                      isSelected && 'ring-2 ring-inset ring-brand-500 bg-brand-50/40',
                      isDragTarget && 'ring-2 ring-inset ring-emerald-500 bg-emerald-50/60'
                    )}
                  >
                    <span className={cn('text-xs font-semibold', isSelected ? 'text-brand-700' : 'text-slate-700')}>
                      {cell.date.getDate()}
                    </span>
                    <div className="space-y-1 w-full">
                      {dayTickets.slice(0, 3).map((tk) => {
                        const style = STATUS_PILL_STYLES[tk.status] || STATUS_PILL_STYLES.new
                        return (
                          <div
                            key={tk.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation()
                              e.dataTransfer.setData('text/plain', tk.id)
                            }}
                            onClick={(e) => {
                              e.stopPropagation()
                              setActiveTicketId(tk.id)
                            }}
                            title="Click to quick view · Drag to reschedule"
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10px] font-semibold border truncate cursor-pointer hover:opacity-85',
                              style.chip
                            )}
                          >
                            {tk.id} · {tk.title}
                          </div>
                        )
                      })}
                      {dayTickets.length > 3 && (
                        <div className="text-[10px] font-semibold text-brand-700">
                          +{dayTickets.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Side Panel: Selected Date Tickets */}
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              {formattedSelected} — Ticket activity
            </h3>
            <Badge tone="brand">{selectedDayTickets.length}</Badge>
          </div>

          {selectedDayTickets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
              <CalendarIcon className="w-5 h-5 text-slate-300 mx-auto mb-2" />
              No ticket activity on this date.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {selectedDayTickets.map((tk) => {
                const cust = companyUsers.find((u) => u.id === tk.customerId)
                return (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => setActiveTicketId(tk.id)}
                    className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-brand-300 hover:bg-brand-50/20 transition-colors space-y-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-brand-700">{tk.id}</span>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={tk.status} />
                        <PriorityBadge priority={tk.priority} />
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-slate-900 line-clamp-2">{tk.title}</div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{cust?.name || tk.customerName || 'Customer'}</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(tk.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <TicketDrawer open={Boolean(activeTicketId)} ticketId={activeTicketId} onClose={() => setActiveTicketId(null)} />

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export Calendar Schedule"
        description="Download scheduled tickets for the selected date range as CSV."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button
              leftIcon={<Download className="w-3.5 h-3.5" />}
              onClick={() => {
                const rangeTickets = companyTickets.filter((t) => {
                  const k = toDateKey(t.scheduledAt || t.createdAt)
                  if (!k) return false
                  if (exportStart && k < exportStart) return false
                  if (exportEnd && k > exportEnd) return false
                  return true
                })
                const headers = ['Date', 'Ticket ID', 'Subject', 'Status', 'Priority', 'Assignee']
                const rows = rangeTickets.map((t) => {
                  const ag = companyUsers.find((u) => u.id === t.assigneeId)
                  return [
                    toDateKey(t.scheduledAt || t.createdAt),
                    t.id,
                    `"${(t.title || '').replace(/"/g, '""')}"`,
                    t.status,
                    t.priority,
                    `"${(ag?.name || 'Unassigned').replace(/"/g, '""')}"`,
                  ].join(',')
                })
                const csv = [headers.join(','), ...rows].join('\n')
                const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `askeva-calendar-${exportStart || 'all'}-to-${exportEnd || 'all'}.csv`
                a.click()
                URL.revokeObjectURL(url)
                setExportOpen(false)
                addToast({
                  title: 'Calendar exported',
                  message: `${rangeTickets.length} scheduled ticket(s) downloaded.`,
                  type: 'success',
                })
              }}
            >
              Download CSV
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Start Date</label>
            <input
              type="date"
              value={exportStart}
              onChange={(e) => setExportStart(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">End Date</label>
            <input
              type="date"
              value={exportEnd}
              onChange={(e) => setExportEnd(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
