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
import { TicketDrawer } from '@/components/elements/TicketDrawer'
import { Badge, Button, Input, PriorityBadge, Select, StatusBadge } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { assignTicket } from '@/redux/slices/ticketsSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function AssignedTicketsPage() {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const users = useSelector((s) => s.users.users)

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
      <div className="grid-1 gap-4 agent-tickets-today-assigned-tickets-grid">
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-11px text-muted bold caps">
            Today Assigned Tickets
          </div>
          <div className="row text-3xl bold text-strong-2 gap-2-5 agent-tickets-today-assigned-row">
            <UserCheck className="icon-lg text-body-2" />
            <span>{kpis.todayAssigned}</span>
          </div>
        </div>
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-11px text-muted bold caps">
            Remaining To Do
          </div>
          <div className="row text-3xl bold text-strong-2 gap-2-5 agent-tickets-today-assigned-row">
            <ClipboardList className="icon-lg text-success-600" />
            <span>{kpis.todo}</span>
          </div>
        </div>
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-11px text-muted bold caps">
            In Progress Tickets
          </div>
          <div className="row text-3xl bold text-strong-2 gap-2-5 agent-tickets-today-assigned-row">
            <Clock className="icon-lg text-success-600" />
            <span>{kpis.inProgress}</span>
          </div>
        </div>
        <div className="p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-11px text-muted bold caps">
            Overdue Tickets
          </div>
          <div className="row text-3xl bold gap-2-5 text-danger-600 agent-tickets-overdue-row">
            <AlertTriangle className="icon-lg text-danger-600" />
            <span>{kpis.overdue}</span>
          </div>
        </div>
      </div>

      {/* My Tickets vs Pending Available Queue */}
      <div className="row border-bottom gap-6">
        {[
          { key: 'my', label: `My Tickets (${myTickets.length})` },
          { key: 'pending', label: `Pending Available (${availablePending.length})` },
        ].map((tab) => (
          <Button
            key={tab.key}
            variant="plain"
            onClick={() => setScopeTab(tab.key)}
            className={cn(
              'text-body text-semibold clickable smooth tab-button',
              scopeTab === tab.key
                ? 'text-28a735 border-28a735'
                : 'text-muted hover-strong tab-idle-strong'
            )}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* View Switcher + Department Filter */}
      <div className="row between gap-3 wrap">
        <div className="inline-row rounded-full p-1 bg-surface-shadow gap-1 agent-tickets-card">
          {[
            { key: 'kanban', label: 'Kanban', icon: Kanban },
            { key: 'list', label: 'List', icon: List },
            { key: 'calendar', label: 'Calendar view', icon: Calendar },
          ].map((m) => {
            const Icon = m.icon
            const active = viewMode === m.key
            return (
              <Button
                key={m.key}
                variant="plain"
                onClick={() => setViewMode(m.key)}
                className={cn(
                  'inline-row text-small rounded-full gap-1-5 text-semibold agent-tickets-view-mode-button',
                  active
                    ? 'shadow bg-28a735 on-primary'
                    : 'option-idle'
                )}
              >
                <Icon className="icon-sm" />
                <span>{m.label}</span>
              </Button>
            )
          })}
        </div>

        <Select
          bare
          size="small"
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">All departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </Select>
      </div>

      {/* Filter Bar (Image 4 style) */}
      <div className="toolbar-box stack-sm-tight">
        <div className="row wrap-gap-2-5">
          <Select
            bare
            size="small"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Filter by status</option>
            <option value="new">New</option>
            <option value="assigned">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Review</option>
            <option value="closed">Complete</option>
          </Select>

          <Select
            bare
            size="small"
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="">Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </Select>

          <Input
            bare
            size="small"
            type="date"
            aria-label="Filter by due date"
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
          />

          <div className="relative-full-width search-box-narrow">
            <Search className="icon-sm text-faint pointer-events-none absolute-left-3 top-2-5" />
            <Input
              bare
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              className="full-width-pl-8"
            />
          </div>

          <Button
            variant="plain"
            onClick={resetFilters}
            className="text-small option-idle text-semibold clickable agent-tickets-reset-filters-button"
          >
            Reset filters
          </Button>
        </div>
      </div>

      <div className="text-right text-small text-muted">
        {filteredTickets.length} tickets shown
      </div>

      {/* Views */}
      {viewMode === 'kanban' && (
        <div className="grid-1 align-top gap-4 agent-tickets-grid">
          {columns.map((col) => (
            <div
              key={col.key}
              className="stack-sm rounded-4-border-80 p-4 bg-surface-shadow agent-tickets-title-card"
            >
              <div className="row between border-bottom-light pb-2">
                <div className="row gap-2">
                  <span className={cn('status-dot', col.dot)} />
                  <span className="text-small bold text-strong-2 tracking-0-05em">
                    {col.title}
                  </span>
                </div>
                <span className="text-11px rounded-full bold p-0-5x2 on-primary agent-tickets-label">
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="text-small text-faint border-border rounded-3 text-center agent-tickets-panel">
                  No tickets
                </div>
              ) : (
                <div className="stack-sm-tight">
                  {col.items.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="stack-xs rounded-3-border clickable p-3-bg-surface smooth agent-tickets-drawer-ticket-id-card"
                    >
                      <div className="row between gap-2">
                        <span className="text-small text-bold-primary-dark code-text">{t.id}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <div className="text-small overflow-hidden text-semibold text-strong-2 text-small-semibold-strong-clipped-2">
                        {t.title}
                      </div>
                      <div className="row text-11px text-muted between">
                        <span>{getCustomerName(t.customerId)}</span>
                        <span>{formatRelativeTime(t.updatedAt || t.createdAt)}</span>
                      </div>
                      {scopeTab === 'pending' && currentUser && (
                        <Button
                          variant="plain"
                          onClick={(e) => {
                            e.stopPropagation()
                            dispatch(assignTicket(t.id, currentUser.id, currentUser))
                            setScopeTab('my')
                          }}
                          className="text-small text-semibold full-width clickable smooth agent-tickets-carry-ticket-button"
                        >
                          Carry Ticket
                        </Button>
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
            <div className="text-center-muted text-small empty-message">No tickets match filters.</div>
          ) : (
            <div className="divided-list">
              {filteredTickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setDrawerTicketId(t.id)}
                  className="row text-small hover-bg-surface-muted-70 between gap-3 agent-tickets-drawer-ticket-id-bar"
                >
                  <div className="stack-tight can-shrink">
                    <div className="row gap-2">
                      <span className="text-bold-primary-dark code-text">{t.id}</span>
                      <StatusBadge status={t.status} />
                      <PriorityBadge priority={t.priority} />
                    </div>
                    <div className="card-title-soft ellipsis">{t.title}</div>
                  </div>
                  <div className="row text-muted gap-3">
                    <span>{getCustomerName(t.customerId)}</span>
                    <Badge tone="slate">{formatDate(t.slaDeadline)}</Badge>
                    {scopeTab === 'pending' && currentUser && (
                      <Button
                        onClick={(e) => {
                          e.stopPropagation()
                          dispatch(assignTicket(t.id, currentUser.id, currentUser))
                          setScopeTab('my')
                        }}
                        variant="primary"
                        size="sm"
                      >
                        Carry Ticket
                      </Button>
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
          <div className="grid-1 align-top gap-4 agent-tickets-calendar-grid">
            <div className="stack-md p-5-bg-surface-shadow rounded-4-border-80 agent-tickets-calendar-card">
              <div className="row between gap-3 wrap">
                <h3 className="text-small caps text-title extrabold">
                  Tickets Calendar
                </h3>
                <div className="row wrap-gap-2">
                  <Button
                    variant="plain"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="row rounded-full size-8 text-body-2 hover-bg-surface-muted agent-tickets-previous-month-button"
                  >
                    <ChevronLeft className="icon-md" />
                  </Button>
                  <Button
                    variant="plain"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="row rounded-full size-8 text-body-2 hover-bg-surface-muted agent-tickets-previous-month-button"
                  >
                    <ChevronRight className="icon-md" />
                  </Button>
                  <Select
                    bare
                    size="small"
                    value={calendarYear}
                    onChange={(e) => setCalendarYear(Number(e.target.value))}
                  >
                    {yearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </Select>
                  <Select
                    bare
                    size="small"
                    value={calendarMonth}
                    onChange={(e) => setCalendarMonth(Number(e.target.value))}
                  >
                    {MONTH_NAMES.map((m, idx) => (
                      <option key={m} value={idx}>
                        {m}
                      </option>
                    ))}
                  </Select>
                  <div className="inline-row rounded-full bg-surface-muted border p-0-5">
                    <Button
                      variant="plain"
                      onClick={() => setCalendarMode('month')}
                      className={cn(
                        'text-small rounded-full text-semibold smooth p-1x3',
                        calendarMode === 'month'
                          ? 'fill-primary shadow'
                          : 'option-idle'
                      )}
                    >
                      Month
                    </Button>
                    <Button
                      variant="plain"
                      onClick={() => setCalendarMode('year')}
                      className={cn(
                        'text-small rounded-full text-semibold smooth p-1x3',
                        calendarMode === 'year'
                          ? 'fill-primary shadow'
                          : 'option-idle'
                      )}
                    >
                      Year
                    </Button>
                  </div>
                </div>
              </div>

              {calendarMode === 'month' ? (
                <div>
                  <div className="pb-2 gap-2 mb-2 grid-cols-7 agent-tickets-grid-2">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="text-right text-11px bold text-body-2 tracking-0-05em agent-tickets-wd-text"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>
                  <div className="gap-2 grid-cols-7">
                    {calendarDays.map(({ date, key, inCurrentMonth }) => {
                      const dayTickets = ticketsByDate.get(key) || []
                      const isSelected = key === selectedDateStr
                      const isToday = key === toDateKey(today)
                      return (
                        <Button
                          key={key}
                          variant="plain"
                          onClick={() => {
                            setSelectedDateStr(key)
                            if (!inCurrentMonth) {
                              setCalendarYear(date.getFullYear())
                              setCalendarMonth(date.getMonth())
                            }
                          }}
                          className={cn(
                            'between stack-column rounded-3 smooth-all text-left agent-tickets-button',
                            !inCurrentMonth && 'agent-tickets-button-not-current-month',
                            inCurrentMonth && !isSelected && 'agent-tickets-button-not-selected',
                            isSelected && 'agent-tickets-button-selected',
                            isToday && !isSelected && 'agent-tickets-button-not-selected-2'
                          )}
                        >
                          <div className="row justify-end full-width">
                            <span
                              className={cn(
                                'text-small bold tabular',
                                isToday && 'text-primary-dark'
                              )}
                            >
                              {String(date.getDate()).padStart(2, '0')}
                            </span>
                          </div>
                          {dayTickets.length > 0 && (
                            <div className="stack-tight full-width">
                              <span className="inline-row text-10px bold p-0-5x1-5 fill-primary agent-tickets-ticket-label">
                                {dayTickets.length} {dayTickets.length === 1 ? 'ticket' : 'tickets'}
                              </span>
                            </div>
                          )}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div className="half-grid pad-top agent-tickets-grid-4">
                  {MONTH_NAMES.map((mName, mIdx) => {
                    const monthPrefix = `${calendarYear}-${String(mIdx + 1).padStart(2, '0')}-`
                    const count = filteredTickets.filter((t) =>
                      getTicketDateKey(t).startsWith(monthPrefix)
                    ).length
                    const isCurrent = mIdx === calendarMonth
                    return (
                      <Button
                        key={mName}
                        variant="plain"
                        onClick={() => {
                          setCalendarMonth(mIdx)
                          setCalendarMode('month')
                        }}
                        className={cn(
                          'smooth-all-p-3-5-outlined-rounded-3',
                          isCurrent
                            ? 'border-secondary agent-tickets-name-button-current'
                            : 'choice-idle'
                        )}
                      >
                        <p className="text-small bold text-title">{mName} {calendarYear}</p>
                        <p className="text-11px text-muted mt-1">
                          {count} {count === 1 ? 'ticket' : 'tickets'}
                        </p>
                      </Button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="table-card">
              <div className="row border-bottom between gap-2 data-cell-compact agent-tickets-bar-2">
                <span className="text-small caps text-title extrabold">
                  Tickets on {formattedSelectedDate}
                </span>
                <span className="inline-row text-11px rounded-full bold pl-2-pr-2 agent-tickets-label-3">
                  {selectedDayTickets.length}
                </span>
              </div>
              <div className="stack-sm-tight p-4 agent-tickets-stack">
                {selectedDayTickets.length === 0 ? (
                  <p className="text-small text-muted">
                    No tickets due or scheduled on this day.
                  </p>
                ) : (
                  selectedDayTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="field-stack rounded-3-border clickable p-3-bg-surface smooth agent-tickets-drawer-ticket-id-card-2"
                    >
                      <div className="row between gap-2">
                        <span className="text-11px text-bold-primary-dark code-text">{t.id}</span>
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="text-small overflow-hidden text-semibold text-strong-2 text-small-semibold-strong-clipped-2">{t.title}</p>
                      <div className="row between gap-2 pt-0-5">
                        <PriorityBadge priority={t.priority} />
                        <span className="text-11px text-muted">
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
