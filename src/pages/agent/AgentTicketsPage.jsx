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
        dot: 'bg-slate-900',
        items: filteredTickets.filter((t) => ['new', 'assigned'].includes(t.status)),
      },
      {
        key: 'in_progress',
        title: 'IN PROGRESS',
        dot: 'bg-emerald-600',
        items: filteredTickets.filter((t) => t.status === 'in_progress'),
      },
      {
        key: 'on_hold',
        title: 'ON HOLD',
        dot: 'bg-amber-500',
        items: filteredTickets.filter((t) => t.status === 'on_hold'),
      },
      {
        key: 'complete',
        title: 'COMPLETE',
        dot: 'bg-green-500',
        items: filteredTickets.filter((t) => ['resolved', 'closed'].includes(t.status)),
      },
    ],
    [filteredTickets]
  )

  return (
    <div className="space-y-5">
      {/* Top 4 KPI Summary Cards (Image 4 style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Today Assigned Tickets
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-2xl font-bold text-slate-900">
            <UserCheck className="w-5 h-5 text-slate-700" />
            <span>{kpis.todayAssigned}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Remaining To Do
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-2xl font-bold text-slate-900">
            <ClipboardList className="w-5 h-5 text-emerald-600" />
            <span>{kpis.todo}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            In Progress Tickets
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-2xl font-bold text-slate-900">
            <Clock className="w-5 h-5 text-emerald-600" />
            <span>{kpis.inProgress}</span>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Overdue Tickets
          </div>
          <div className="mt-2 flex items-center gap-2.5 text-2xl font-bold text-rose-600">
            <AlertTriangle className="w-5 h-5 text-rose-600" />
            <span>{kpis.overdue}</span>
          </div>
        </div>
      </div>

      {/* My Tickets vs Pending Available Queue */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        {[
          { key: 'my', label: `My Tickets (${myTickets.length})` },
          { key: 'pending', label: `Pending Available (${availablePending.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setScopeTab(tab.key)}
            className={cn(
              'pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
              scopeTab === tab.key
                ? 'border-[#28a735] text-[#28a735]'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* View Switcher + Department Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full bg-white border border-slate-200 p-1 shadow-sm gap-1">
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
                  'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                  active
                    ? 'bg-[#28a735] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            )
          })}
        </div>

        <select
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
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
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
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
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      </div>

      <div className="text-right text-xs text-slate-500">
        {filteredTickets.length} tickets shown
      </div>

      {/* Views */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {columns.map((col) => (
            <div
              key={col.key}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3 min-h-[260px]"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className={cn('w-2 h-2 rounded-full', col.dot)} />
                  <span className="text-xs font-bold tracking-wider text-slate-900">
                    {col.title}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[11px] font-bold">
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                  No tickets
                </div>
              ) : (
                <div className="space-y-2.5">
                  {col.items.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="rounded-xl border border-slate-200 p-3 space-y-2 hover:border-brand-400 transition-colors cursor-pointer bg-white"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-brand-700">{t.id}</span>
                        <PriorityBadge priority={t.priority} />
                      </div>
                      <div className="text-xs font-semibold text-slate-900 line-clamp-2">
                        {t.title}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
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
                          className="w-full h-8 rounded-lg bg-[#28a735] hover:bg-[#218c2c] text-white text-xs font-semibold transition-colors cursor-pointer"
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
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {filteredTickets.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">No tickets match filters.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTickets.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setDrawerTicketId(t.id)}
                  className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 cursor-pointer text-xs"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-brand-700">{t.id}</span>
                      <StatusBadge status={t.status} />
                      <PriorityBadge priority={t.priority} />
                    </div>
                    <div className="font-semibold text-slate-900 text-sm truncate">{t.title}</div>
                  </div>
                  <div className="text-slate-500 flex items-center gap-3">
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
                        className="px-3 py-1.5 rounded-lg bg-[#28a735] hover:bg-[#218c2c] text-white text-xs font-semibold transition-colors cursor-pointer"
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
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Tickets Calendar
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="w-8 h-8 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <select
                    value={calendarYear}
                    onChange={(e) => setCalendarYear(Number(e.target.value))}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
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
                    className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {MONTH_NAMES.map((m, idx) => (
                      <option key={m} value={idx}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <div className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => setCalendarMode('month')}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-semibold transition-colors',
                        calendarMode === 'month'
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setCalendarMode('year')}
                      className={cn(
                        'px-3 py-1 rounded-full text-xs font-semibold transition-colors',
                        calendarMode === 'year'
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      Year
                    </button>
                  </div>
                </div>
              </div>

              {calendarMode === 'month' ? (
                <div>
                  <div className="grid grid-cols-7 gap-2 border-b border-slate-300 pb-2 mb-2">
                    {WEEKDAYS.map((wd) => (
                      <div
                        key={wd}
                        className="text-right pr-1.5 text-[11px] font-bold tracking-wider text-slate-700"
                      >
                        {wd}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2">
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
                            'min-h-[76px] rounded-xl border p-2 flex flex-col justify-between text-left transition-all',
                            !inCurrentMonth && 'bg-stone-100/80 border-slate-200/70 text-slate-400',
                            inCurrentMonth && !isSelected && 'bg-white border-slate-200 hover:border-brand-300 text-slate-800',
                            isSelected && 'bg-brand-100/80 border-brand-600 ring-1 ring-brand-500 text-slate-900',
                            isToday && !isSelected && 'border-brand-400'
                          )}
                        >
                          <div className="w-full flex items-center justify-end">
                            <span
                              className={cn(
                                'text-xs font-bold tabular-nums',
                                isToday && 'text-brand-700'
                              )}
                            >
                              {String(date.getDate()).padStart(2, '0')}
                            </span>
                          </div>
                          {dayTickets.length > 0 && (
                            <div className="space-y-1 w-full">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-brand-600 text-white text-[10px] font-bold">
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
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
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
                          'rounded-xl border p-3.5 text-left transition-all',
                          isCurrent
                            ? 'border-brand-500 bg-brand-50/70'
                            : 'border-slate-200 bg-white hover:border-brand-300'
                        )}
                      >
                        <p className="text-xs font-bold text-slate-800">{mName} {calendarYear}</p>
                        <p className="text-[11px] text-slate-500 mt-1">
                          {count} {count === 1 ? 'ticket' : 'tickets'}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-stone-100/90 border-b border-slate-200 flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                  Tickets on {formattedSelectedDate}
                </span>
                <span className="inline-flex items-center justify-center min-w-[24px] h-5 px-2 rounded-full bg-brand-950 text-white text-[11px] font-bold">
                  {selectedDayTickets.length}
                </span>
              </div>
              <div className="p-4 space-y-2.5 bg-gradient-to-b from-white to-brand-50/40 min-h-[120px]">
                {selectedDayTickets.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No tickets due or scheduled on this day.
                  </p>
                ) : (
                  selectedDayTickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setDrawerTicketId(t.id)}
                      className="rounded-xl border border-slate-200 bg-white p-3 space-y-1.5 hover:border-brand-400 cursor-pointer transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-brand-700">{t.id}</span>
                        <StatusBadge status={t.status} />
                      </div>
                      <p className="text-xs font-semibold text-slate-900 line-clamp-2">{t.title}</p>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <PriorityBadge priority={t.priority} />
                        <span className="text-[11px] text-slate-500">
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
