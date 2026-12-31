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
    <div className="stack-lg">
      <div>
        <div className="stat-label">
          Tickets <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">Calendar</span>
        </div>
        <h1 className="page-title">Calendar</h1>
        <p className="page-subtitle">
          Ticket activity, SLA deadlines, and date-wise support schedule
        </p>
      </div>

      {/* Single-Row Filter Toolbar (Image 2 style) */}
      <div className="ticket-calendar-tickets-card">
        <div className="ticket-calendar-block">
          <Search className="search-icon-small" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="ticket-calendar-search-input"
          />
        </div>

        <select
          aria-label="Filter status"
          value={statusTab}
          onChange={(e) => setStatusTab(e.target.value)}
          className="ticket-calendar-filter-status-select"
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
          className="ticket-calendar-filter-status-select"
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
          className="ticket-calendar-filter-status-select"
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
          className="ticket-calendar-filter-status-select"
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
          className="ticket-calendar-filter-status-select"
        >
          <option value="">All teams</option>
          <option value="L1">L1 Support</option>
          <option value="L2">L2 Support</option>
          <option value="MANAGER">Managers</option>
        </select>

        <button
          type="button"
          onClick={() => setExportOpen(true)}
          className="toolbar-button"
        >
          <Download className="icon-sm" />
          Export
        </button>
      </div>

      <div className="ticket-calendar-today-grid">
        {/* Calendar Card */}
        <div className="ticket-calendar-today-card">
          <div className="wrap-bar-lg">
            <div className="row">
              <button
                type="button"
                onClick={() => handleNav(-1)}
                className="ticket-calendar-previous-button"
                aria-label="Previous"
              >
                <ChevronLeft className="icon-md" />
              </button>
              <button
                type="button"
                onClick={() => handleNav(1)}
                className="ticket-calendar-previous-button"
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
                className="ticket-calendar-today-button"
              >
                Today
              </button>
            </div>

            <h2 className="section-title">
              {cursorDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
            </h2>

            <div className="ticket-calendar-panel">
              {['month', 'week', 'day'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setViewMode(m)}
                  className={cn(
                    'ticket-calendar-view-mode-button',
                    viewMode === m ? 'fill-primary' : 'option-idle'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Legend Pills */}
          <div className="wrap-row">
            {Object.entries(STATUS_PILL_STYLES).map(([key, meta]) => (
              <span
                key={key}
                className="ticket-calendar-label"
              >
                <span className={cn('status-dot', meta.dot)} />
                {meta.label} <span className="text-bold-strong">{statusCounts[key]}</span>
              </span>
            ))}
            <span className="ticket-calendar-overdue-sla-label">
              <span className="ticket-calendar-label-2" />
              Overdue SLA <span className="ticket-calendar-overdue-label">{statusCounts.overdue}</span>
            </span>
          </div>

          {/* Calendar Grid */}
          <div className="framed-box">
            {viewMode !== 'day' && (
              <div className="ticket-calendar-grid askeva-table-head">
                {WEEKDAYS.map((day) => (
                  <div key={day} className="ticket-calendar-day-text">
                    {day}
                  </div>
                ))}
              </div>
            )}
            <div className={cn('ticket-calendar-grid-2', viewMode === 'day' ? 'ticket-calendar-grid-2-day' : 'ticket-calendar-grid-2-not-day')}>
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
                      'ticket-calendar-selected-date-key-column',
                      !cell.inMonth && 'ticket-calendar-selected-date-key-column-not-month',
                      isSelected && 'ticket-calendar-selected-date-key-column-selected',
                      isDragTarget && 'ticket-calendar-selected-date-key-column-drag-target'
                    )}
                  >
                    <span className={cn('text-small-semibold', isSelected ? 'text-primary-dark' : 'text-body')}>
                      {cell.date.getDate()}
                    </span>
                    <div className="ticket-calendar-stack">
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
                        <div className="ticket-calendar-more-text">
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
        <div className="ticket-calendar-formatted-selected-card">
          <div className="bar">
            <h3 className="card-title">
              {formattedSelected} — Ticket activity
            </h3>
            <Badge tone="brand">{selectedDayTickets.length}</Badge>
          </div>

          {selectedDayTickets.length === 0 ? (
            <div className="ticket-calendar-ticket-activity-date-panel">
              <CalendarIcon className="ticket-calendar-icon" />
              No ticket activity on this date.
            </div>
          ) : (
            <div className="ticket-calendar-stack-2">
              {selectedDayTickets.map((tk) => {
                const cust = companyUsers.find((u) => u.id === tk.customerId)
                return (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => setActiveTicketId(tk.id)}
                    className="ticket-calendar-active-ticket-id-button"
                  >
                    <div className="bar-gap">
                      <span className="text-code-small-bold-primary-dark">{tk.id}</span>
                      <div className="row-sm">
                        <StatusBadge status={tk.status} />
                        <PriorityBadge priority={tk.priority} />
                      </div>
                    </div>
                    <div className="text-small-semibold-strong-clipped-2">{tk.title}</div>
                    <div className="ticket-calendar-bar">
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
        <div className="half-grid">
          <div>
            <label className="field-label">Start Date</label>
            <input
              type="date"
              value={exportStart}
              onChange={(e) => setExportStart(e.target.value)}
              className="ticket-calendar-export-start-input"
            />
          </div>
          <div>
            <label className="field-label">End Date</label>
            <input
              type="date"
              value={exportEnd}
              onChange={(e) => setExportEnd(e.target.value)}
              className="ticket-calendar-export-start-input"
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
