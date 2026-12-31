import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Kanban,
  List,
  Search,
  UserCheck,
} from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, PriorityBadge, StatusBadge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function AgentTicketsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const users = useUserStore((s) => s.users)

  const [scopeTab, setScopeTab] = useState('my') // my | pending
  const [viewMode, setViewMode] = useState('kanban') // kanban | list | calendar
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [dueDateFilter, setDueDateFilter] = useState('')
  const [search, setSearch] = useState('')
  const [drawerTicketId, setDrawerTicketId] = useState(() => searchParams.get('ticket'))

  const today = useMemo(() => new Date(), [])
  const [calendarYear, setCalendarYear] = useState(() => today.getFullYear())
  const [calendarMonth, setCalendarMonth] = useState(() => today.getMonth())
  const [calendarMode, setCalendarMode] = useState('month') // month | year
  const [selectedDateStr, setSelectedDateStr] = useState(() => today.toISOString().slice(0, 10))

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) setDrawerTicketId(qTicket)
  }, [searchParams])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          (t.ownerAgentId === currentUser?.id || t.assigneeId === currentUser?.id)
      ),
    [tickets, currentUser]
  )

  const availablePending = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          !t.assigneeId &&
          !['resolved', 'closed'].includes(t.status)
      ),
    [tickets, currentUser?.companyId]
  )

  const activeSourceTickets = scopeTab === 'pending' ? availablePending : myTickets

  const departments = useMemo(
    () => Array.from(new Set(activeSourceTickets.map((t) => t.category || t.department).filter(Boolean))),
    [activeSourceTickets]
  )

  const kpis = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10)
    const todayAssigned = myTickets.filter(
      (t) => t.createdAt && new Date(t.createdAt).toISOString().slice(0, 10) === todayStr
    ).length
    const todo = myTickets.filter((t) => ['new', 'assigned'].includes(t.status)).length
    const inProgress = myTickets.filter((t) => t.status === 'in_progress').length
    const overdue = myTickets.filter(
      (t) => !['resolved', 'closed', 'on_hold'].includes(t.status) && getSlaStatus(t).breached
    ).length
    return { todayAssigned, todo, inProgress, overdue }
  }, [myTickets])

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return activeSourceTickets.filter((t) => {
      if (departmentFilter && (t.category || t.department) !== departmentFilter) return false
      if (statusFilter && t.status !== statusFilter) return false
      if (priorityFilter && t.priority !== priorityFilter) return false
      if (dueDateFilter) {
        const dueStr = t.slaDeadline ? new Date(t.slaDeadline).toISOString().slice(0, 10) : ''
        if (dueStr !== dueDateFilter) return false
      }
      if (q) {
        const match =
          t.id.toLowerCase().includes(q) ||
          (t.title || '').toLowerCase().includes(q) ||
          (t.category || '').toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  }, [activeSourceTickets, departmentFilter, statusFilter, priorityFilter, dueDateFilter, search])

  const resetFilters = () => {
    setDepartmentFilter('')
    setStatusFilter('')
    setPriorityFilter('')
    setDueDateFilter('')
    setSearch('')
  }

  const getCustomerName = (id) => users.find((u) => u.id === id)?.name || 'Customer'

  const columns = useMemo(
    () => [
      {
        key: 'todo',
        title: 'TO DO',
        dot: 'agent-tickets-todo-dot',
        items: filteredTickets.filter((t) => ['new', 'assigned'].includes(t.status)),
      },
      {
        key: 'in_progress',
        title: 'IN PROGRESS',
        dot: 'agent-tickets-progress-dot',
        items: filteredTickets.filter((t) => t.status === 'in_progress'),
      },
      {
        key: 'on_hold',
        title: 'ON HOLD',
        dot: 'bar-warning',
        items: filteredTickets.filter((t) => t.status === 'on_hold'),
      },
      {
        key: 'complete',
        title: 'COMPLETE',
        dot: 'agent-tickets-complete-dot',
        items: filteredTickets.filter((t) => ['resolved', 'closed'].includes(t.status)),
      },
    ],
    [filteredTickets]
  )

  return (
    <div className="stack-lg">
      {/* Top 4 KPI Summary Cards (Image 4 style) */}
      <div className="agent-tickets-today-assigned-tickets-grid">
        <div className="agent-tickets-today-assigned-tickets-card">
          <div className="agent-tickets-today-assigned-tickets-text">
            Today Assigned Tickets
          </div>
          <div className="agent-tickets-today-assigned-row">
            <UserCheck className="agent-tickets-user-check-icon" />
            <span>{kpis.todayAssigned}</span>
          </div>
        </div>
        <div className="agent-tickets-today-assigned-tickets-card">
          <div className="agent-tickets-today-assigned-tickets-text">
            Remaining To Do
          </div>
          <div className="agent-tickets-today-assigned-row">
            <ClipboardList className="agent-tickets-clipboard-list-icon" />
            <span>{kpis.todo}</span>
          </div>
        </div>
        <div className="agent-tickets-today-assigned-tickets-card">
          <div className="agent-tickets-today-assigned-tickets-text">
            In Progress Tickets
          </div>
          <div className="agent-tickets-today-assigned-row">
            <Clock className="agent-tickets-clipboard-list-icon" />
            <span>{kpis.inProgress}</span>
          </div>
        </div>
        <div className="agent-tickets-today-assigned-tickets-card">
          <div className="agent-tickets-today-assigned-tickets-text">
            Overdue Tickets
          </div>
          <div className="agent-tickets-overdue-row">
            <AlertTriangle className="agent-tickets-alert-triangle-icon" />
            <span>{kpis.overdue}</span>
          </div>
        </div>
      </div>

      {/* My Tickets vs Pending Available Queue */}
      <div className="tab-bar">
        {[
          { key: 'my', label: `My Tickets (${myTickets.length})` },
          { key: 'pending', label: `Pending Available (${availablePending.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setScopeTab(tab.key)}
            className={cn(
              'tab-button',
              scopeTab === tab.key
                ? 'agent-tickets-scope-tab-button-scope-tab'
                : 'tab-idle-strong'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* View Switcher + Department Filter */}
      <div className="wrap-bar-lg">
        <div className="agent-tickets-card">
          {[
            { key: 'kanban', label: 'Kanban', icon: Kanban },
            { key: 'list', label: 'List', icon: List },
            { key: 'calendar', label: 'Calendar view', icon: Calendar },
          ].map((m) => {
            const Icon = m.icon
            const active = viewMode === m.key
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setViewMode(m.key)}
                className={cn(
                  'agent-tickets-view-mode-button',
                  active
                    ? 'agent-tickets-view-mode-button-active'
                    : 'option-idle'
                )}
              >
                <Icon className="icon-sm" />
                <span>{m.label}</span>
              </button>
            )
          })}
        </div>

        <select
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="agent-tickets-filter-department-select"
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Filter Bar (Image 4 style) */}
      <div className="agent-tickets-filter-status-card">
        <div className="agent-tickets-filter-status-row">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">Filter by status</option>
            <option value="new">New</option>
            <option value="assigned">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Review</option>
            <option value="closed">Complete</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="filter-select"
          >
            <option value="">Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <input
            type="date"
            aria-label="Filter by due date"
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
            className="filter-select"
          />

          <div className="search-box-narrow">
            <Search className="search-icon-small" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              className="agent-tickets-search-tickets-input"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="agent-tickets-reset-filters-button"
          >
            Reset filters
          </button>
        </div>
      </div>

      <div className="agent-tickets-shown-text">
        {filteredTickets.length} tickets shown
      </div>

      {/* Views */}
      {viewMode === 'kanban' && (
        <div className="agent-tickets-grid">
          {columns.map((col) => (
            <div
              key={col.key}
              className="agent-tickets-title-card"
            >
              <div className="agent-tickets-title-bar">
                <div className="row">
                  <span className={cn('status-dot', col.dot)} />
                  <span className="agent-tickets-title-label">
                    {col.title}
                  </span>
                </div>
                <span className="agent-tickets-label">
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="agent-tickets-panel">
                  No tickets
                </div>
              ) : (
                <div className="stack-sm-tight">
                  {col.items.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="agent-tickets-drawer-ticket-id-card"
                    >
                      <div className="bar-gap">
                        <span className="text-code-small-bold-primary-dark">{t.id}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <div className="text-small-semibold-strong-clipped-2">
                        {t.title}
                      </div>
                      <div className="agent-tickets-bar">
                        <span>{getCustomerName(t.customerId)}</span>
                        <span>{formatRelativeTime(t.updatedAt || t.createdAt)}</span>
                      </div>
                      {scopeTab === 'pending' && currentUser && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            assignTicket(t.id, currentUser.id, currentUser)
                            setScopeTab('my')
                          }}
                          className="agent-tickets-carry-ticket-button"
                        >
                          Carry Ticket
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="table-card">
          {filteredTickets.length === 0 ? (
            <div className="empty-message">No tickets match filters.</div>
          ) : (
            <div className="divided-list">
              {filteredTickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setDrawerTicketId(t.id)}
                  className="agent-tickets-drawer-ticket-id-bar"
                >
                  <div className="stack-tight-shrink">
                    <div className="row">
                      <span className="agent-tickets-id-label">{t.id}</span>
                      <StatusBadge status={t.status} />
                      <PriorityBadge priority={t.priority} />
                    </div>
                    <div className="text-medium-semibold-strong-clipped">{t.title}</div>
                  </div>
                  <div className="agent-tickets-row">
                    <span>{getCustomerName(t.customerId)}</span>
                    <Badge tone="slate">{formatDate(t.slaDeadline)}</Badge>
                    {scopeTab === 'pending' && currentUser && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          assignTicket(t.id, currentUser.id, currentUser)
                          setScopeTab('my')
                        }}
                        className="agent-tickets-carry-ticket-button-2"
                      >
                        Carry Ticket
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {viewMode === 'calendar' && (() => {
        const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        const WEEKDAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
        const toDateKey = (d) => {
          const y = d.getFullYear()
          const m = String(d.getMonth() + 1).padStart(2, '0')
          const day = String(d.getDate()).padStart(2, '0')
          return `${y}-${m}-${day}`
        }
        const getTicketDateKey = (t) => {
          const raw = t.slaDeadline || t.createdAt
          if (!raw) return ''
          const parsed = new Date(raw)
          return Number.isNaN(parsed.getTime()) ? '' : toDateKey(parsed)
        }

        const ticketsByDate = new Map()
        filteredTickets.forEach((t) => {
          const key = getTicketDateKey(t)
          if (!key) return
          if (!ticketsByDate.has(key)) ticketsByDate.set(key, [])
          ticketsByDate.get(key).push(t)
        })

        const firstOfMonth = new Date(calendarYear, calendarMonth, 1)
        const startOffset = firstOfMonth.getDay()
        const gridStart = new Date(calendarYear, calendarMonth, 1 - startOffset)
        const calendarDays = Array.from({ length: 42 }, (_, idx) => {
          const d = new Date(gridStart)
          d.setDate(gridStart.getDate() + idx)
          return {
            date: d,
            key: toDateKey(d),
            inCurrentMonth: d.getMonth() === calendarMonth && d.getFullYear() === calendarYear,
          }
        })

        const shiftMonth = (delta) => {
          const next = new Date(calendarYear, calendarMonth + delta, 1)
          setCalendarYear(next.getFullYear())
          setCalendarMonth(next.getMonth())
        }

        const yearOptions = Array.from({ length: 5 }, (_, i) => today.getFullYear() - 2 + i)
        const selectedDayTickets = ticketsByDate.get(selectedDateStr) || []
        const formattedSelectedDate = selectedDateStr
          ? selectedDateStr.split('-').reverse().join('/')
          : ''

        return (
          <div className="agent-tickets-calendar-grid">
            <div className="agent-tickets-calendar-card">
              <div className="wrap-bar-lg">
                <h3 className="agent-tickets-calendar-heading">
                  Tickets Calendar
                </h3>
                <div className="wrap-row">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="agent-tickets-previous-month-button"
                  >
                    <ChevronLeft className="icon-md" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="agent-tickets-previous-month-button"
                  >
                    <ChevronRight className="icon-md" />
                  </button>
                  <select
                    value={calendarYear}
                    onChange={(e) => setCalendarYear(Number(e.target.value))}
                    className="agent-tickets-calendar-year-select"
                  >
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <select
                    value={calendarMonth}
                    onChange={(e) => setCalendarMonth(Number(e.target.value))}
                    className="agent-tickets-calendar-year-select"
                  >
                    {MONTH_NAMES.map((m, idx) => (
                      <option key={m} value={idx}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <div className="agent-tickets-month-panel">
                    <button
                      type="button"
                      onClick={() => setCalendarMode('month')}
                      className={cn(
                        'agent-tickets-calendar-mode-button',
                        calendarMode === 'month'
                          ? 'agent-tickets-calendar-mode-button-month'
                          : 'option-idle'
                      )}
                    >
                      Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarMode('year')}
                      className={cn(
                        'agent-tickets-calendar-mode-button',
                        calendarMode === 'year'
                          ? 'agent-tickets-calendar-mode-button-month'
                          : 'option-idle'
                      )}
                    >
                      Year
                    </button>
                  </div>
                </div>
              </div>

              {calendarMode === 'month' ? (
                <div>
                  <div className="agent-tickets-grid-2">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="agent-tickets-wd-text"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>
                  <div className="agent-tickets-grid-3">
                    {calendarDays.map(({ date, key, inCurrentMonth }) => {
                      const dayTickets = ticketsByDate.get(key) || []
                      const isSelected = key === selectedDateStr
                      const isToday = key === toDateKey(today)
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setSelectedDateStr(key)
                            if (!inCurrentMonth) {
                              setCalendarYear(date.getFullYear())
                              setCalendarMonth(date.getMonth())
                            }
                          }}
                          className={cn(
                            'agent-tickets-button',
                            !inCurrentMonth && 'agent-tickets-button-not-current-month',
                            inCurrentMonth && !isSelected && 'agent-tickets-button-not-selected',
                            isSelected && 'agent-tickets-button-selected',
                            isToday && !isSelected && 'agent-tickets-button-not-selected-2'
                          )}
                        >
                          <div className="agent-tickets-actions">
                            <span
                              className={cn(
                                'agent-tickets-label-2',
                                isToday && 'text-primary-dark'
                              )}
                            >
                              {String(date.getDate()).padStart(2, '0')}
                            </span>
                          </div>
                          {dayTickets.length > 0 && (
                            <div className="agent-tickets-ticket-stack">
                              <span className="agent-tickets-ticket-label">
                                {dayTickets.length} {dayTickets.length === 1 ? 'ticket' : 'tickets'}
                              </span>
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div className="agent-tickets-grid-4">
                  {MONTH_NAMES.map((mName, mIdx) => {
                    const monthPrefix = `${calendarYear}-${String(mIdx + 1).padStart(2, '0')}-`
                    const count = filteredTickets.filter((t) =>
                      getTicketDateKey(t).startsWith(monthPrefix)
                    ).length
                    const isCurrent = mIdx === calendarMonth
                    return (
                      <button
                        key={mName}
                        type="button"
                        onClick={() => {
                          setCalendarMonth(mIdx)
                          setCalendarMode('month')
                        }}
                        className={cn(
                          'agent-tickets-name-button',
                          isCurrent
                            ? 'agent-tickets-name-button-current'
                            : 'choice-idle'
                        )}
                      >
                        <p className="agent-tickets-name-text">{mName} {calendarYear}</p>
                        <p className="agent-tickets-count-text">
                          {count} {count === 1 ? 'ticket' : 'tickets'}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="table-card">
              <div className="agent-tickets-bar-2">
                <span className="agent-tickets-calendar-heading">
                  Tickets on {formattedSelectedDate}
                </span>
                <span className="agent-tickets-label-3">
                  {selectedDayTickets.length}
                </span>
              </div>
              <div className="agent-tickets-stack">
                {selectedDayTickets.length === 0 ? (
                  <p className="text-small-muted">
                    No tickets due or scheduled on this day.
                  </p>
                ) : (
                  selectedDayTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="agent-tickets-drawer-ticket-id-card-2"
                    >
                      <div className="bar-gap">
                        <span className="agent-tickets-id-label-2">{t.id}</span>
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="text-small-semibold-strong-clipped-2">{t.title}</p>
                      <div className="agent-tickets-due-bar">
                        <PriorityBadge priority={t.priority} />
                        <span className="text-tiny-muted">
                          Due {formatDate(t.slaDeadline)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )
      })()}

      <TicketDrawer
        ticketId={drawerTicketId}
        onClose={() => {
          setDrawerTicketId(null)
          if (searchParams.get('ticket')) setSearchParams({})
        }}
      />
    </div>
  )
}
