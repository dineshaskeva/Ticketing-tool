import { useMemo, useState } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, Download, Search } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, Button, Modal, PriorityBadge, StatusBadge } from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { rescheduleTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { getSlaStatus } from '@/utils/domain/sla'
import { getWeekdays } from '@/utils/entities/ticketUtils'

const WEEKDAYS = getWeekdays()

const STATUS_PILL_STYLES = {
  new: { label: 'New', dot: 'bar-sky', chip: 'ticket-calendar-new-chip' },
  assigned: { label: 'To Do', dot: 'ticket-calendar-do-dot', chip: 'ticket-calendar-do-chip' },
  in_progress: { label: 'In Progress', dot: 'bar-warning', chip: 'ticket-calendar-progress-chip' },
  on_hold: { label: 'On Hold', dot: 'ticket-calendar-hold-dot', chip: 'ticket-calendar-hold-chip' },
  resolved: { label: 'Review', dot: 'ticket-calendar-review-dot', chip: 'ticket-calendar-review-chip' },
  closed: { label: 'Complete', dot: 'bar-success', chip: 'ticket-calendar-complete-chip' },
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
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const users = useSelector((s) => s.users.users)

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
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Tickets <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Calendar</span>
        </div>
        <h1 className="page-title">Calendar</h1>
        <p className="text-body text-muted mt-0-5">
          Ticket activity, SLA deadlines, and date-wise support schedule
        </p>
      </div>

      {/* Single-Row Filter Toolbar (Image 2 style) */}
      <div className="row rounded-4-border-80 wrap-gap-2 p-3-bg-surface shadow">
        <div className="w-44 anchor ticket-calendar-block">
          <Search className="icon-sm text-faint pointer-events-none absolute-left-3 top-2-5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="input input-sm full-width-pl-8"
          />
        </div>

        <select
          aria-label="Filter status"
          value={statusTab}
          onChange={(e) => setStatusTab(e.target.value)}
          className="input input-sm"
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
          className="input input-sm"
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
          className="input input-sm"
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
          className="input input-sm"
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
          className="input input-sm"
        >
          <option value="">All teams</option>
          <option value="L1">L1 Support</option>
          <option value="L2">L2 Support</option>
          <option value="MANAGER">Managers</option>
        </select>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="btn btn-secondary btn-sm push-right"
        >
          <Download className="icon-sm" />
          Export
        </button>
      </div>

      <div className="grid-1 gap-5 align-top ticket-calendar-today-grid">
        {/* Calendar Card */}
        <div className="stack-md p-5-bg-surface-shadow rounded-4-border-80 ticket-calendar-today-card">
          <div className="row between gap-3 wrap">
            <div className="row gap-2">
              <button
                type="button"
                onClick={() => handleNav(-1)}
                className="row rounded-2-border size-8 text-secondary clickable ticket-calendar-previous-button"
                aria-label="Previous"
              >
                <ChevronLeft className="icon-md" />
              </button>
              <button
                type="button"
                onClick={() => handleNav(1)}
                className="row rounded-2-border size-8 text-secondary clickable ticket-calendar-previous-button"
                aria-label="Next"
              >
                <ChevronRight className="icon-md" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date()
                  setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1))
                  setSelectedDateKey(toDateKey(now))
                }}
                className="btn btn-secondary btn-sm"
              >
                Today
              </button>
            </div>

            <h2 className="text-large bold text-strong-2">
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>

            <div className="inline-row rounded-full bg-surface-muted border p-0-5">
              {['month', 'week', 'day'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={cn(
                    'text-small rounded-full text-semibold clickable capitalize ticket-calendar-view-mode-button',
                    viewMode === m ? 'fill-primary' : 'option-idle'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Legend Pills */}
          <div className="row wrap-gap-2">
            {Object.entries(STATUS_PILL_STYLES).map(([key, meta]) => (
              <span
                key={key}
                className="inline-row text-small rounded-full gap-1-5 medium ticket-calendar-label"
              >
                <span className={cn('status-dot', meta.dot)} />
                {meta.label} <span className="bold text-strong-2">{statusCounts[key]}</span>
              </span>
            ))}
            <span className="inline-row text-small rounded-full gap-1-5 medium ticket-calendar-overdue-sla-label">
              <span className="rounded-full h-2 ticket-calendar-label-2" />
              Overdue SLA <span className="bold">{statusCounts.overdue}</span>
            </span>
          </div>

          {/* Calendar Grid */}
          <div className="rounded-3-border overflow-hidden">
            {viewMode !== 'day' && (
              <div className="border-bottom grid-cols-7 askeva-table-head">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="text-11px bold text-body-2 p-2x3">
                    {day}
                  </div>
                ))}
              </div>
            )}
            <div className={cn('grid ticket-calendar-grid-2', viewMode === 'day' ? 'ticket-calendar-grid-2-day' : 'ticket-calendar-grid-2-not-day')}>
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
                      if (draggedId) dispatch(rescheduleTicket(draggedId, cell.key, currentUser))
                    }}
                    className={cn(
                      'ticket-calendar-selected-date-key-column',
                      !cell.inMonth && 'ticket-calendar-selected-date-key-column-not-month',
                      isSelected && 'ticket-calendar-selected-date-key-column-selected',
                      isDragTarget && 'ticket-calendar-selected-date-key-column-drag-target'
                    )}
                  >
                    <span className={cn('text-small-semibold', isSelected ? 'text-primary-dark' : 'text-body-2')}>
                      {cell.date.getDate()}
                    </span>
                    <div className="stack-tight full-width">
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
                              'ticket-calendar-id-panel',
                              style.chip
                            )}
                          >
                            {tk.id} · {tk.title}
                          </div>
                        )
                      })}
                      {dayTickets.length > 3 && (
                        <div className="text-10px text-semibold text-primary-dark">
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
        <div className="stack-md p-5-bg-surface-shadow rounded-4-border-80 ticket-calendar-formatted-selected-card">
          <div className="row between">
            <h3 className="text-body bold text-strong-2">
              {formattedSelected} — Ticket activity
            </h3>
            <Badge tone="brand">{selectedDayTickets.length}</Badge>
          </div>

          {selectedDayTickets.length === 0 ? (
            <div className="text-center-muted text-small border-border p-6 rounded-3 ticket-calendar-ticket-activity-date-panel">
              <CalendarIcon className="icon-lg text-pale mb-2 push-right-mr-auto" />
              No ticket activity on this date.
            </div>
          ) : (
            <div className="overflow-y-auto stack-sm-tight ticket-calendar-stack-2">
              {selectedDayTickets.map((tk) => {
                const cust = companyUsers.find((u) => u.id === tk.customerId)
                return (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => setActiveTicketId(tk.id)}
                    className="stack-xs rounded-3-border full-width clickable hover-border-primary-300 ticket-calendar-active-ticket-id-button"
                  >
                    <div className="row between gap-2">
                      <span className="text-small text-bold-primary-dark code-text">{tk.id}</span>
                      <div className="row gap-1-5">
                        <StatusBadge status={tk.status} />
                        <PriorityBadge priority={tk.priority} />
                      </div>
                    </div>
                    <div className="text-small overflow-hidden text-semibold text-strong-2 text-small-semibold-strong-clipped-2">{tk.title}</div>
                    <div className="row text-11px text-muted between">
                      <span>{cust?.name || tk.customerName || 'Customer'}</span>
                      <span className="inline-row-tight">
                        <Clock className="icon-xs" />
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
              leftIcon={<Download className="icon-sm" />}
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
                dispatch(addToast({
                  title: 'Calendar exported',
                  message: `${rangeTickets.length} scheduled ticket(s) downloaded.`,
                  type: 'success',
                }))
              }}
            >
              Download CSV
            </Button>
          </>
        }
      >
        <div className="half-grid">
          <div>
            <label className="text-small block text-semibold mb-1-5-body">Start Date</label>
            <input
              type="date"
              value={exportStart}
              onChange={(e) => setExportStart(e.target.value)}
              className="input full-width"
            />
          </div>
          <div>
            <label className="text-small block text-semibold mb-1-5-body">End Date</label>
            <input
              type="date"
              value={exportEnd}
              onChange={(e) => setExportEnd(e.target.value)}
              className="input full-width"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
