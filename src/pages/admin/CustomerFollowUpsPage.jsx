import { useEffect, useMemo, useState } from 'react'
import { AlarmClock, Bell, Bookmark, CalendarClock, CheckCircle2, Clock, Trash2, X } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, PriorityBadge, StatusBadge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useNotificationStore } from '@/store/notificationStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getSlaStatus } from '@/utils/domain/sla'
import { cn } from '@/utils/helpers/cn'
import { formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

const PRESET_STORAGE_KEY = 'askeva-followup-filter-presets-v1'
const REMINDER_STORAGE_KEY = 'askeva-followup-reminders-v1'

function loadSavedPresets(companyId) {
  try {
    const raw = localStorage.getItem(`${PRESET_STORAGE_KEY}-${companyId}`)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function loadReminders(companyId) {
  try {
    const raw = localStorage.getItem(`${REMINDER_STORAGE_KEY}-${companyId}`)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function CustomerFollowUpsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const addMessage = useTicketStore((s) => s.addMessage)
  const updateTicket = useTicketStore((s) => s.updateTicket)
  const rescheduleTicket = useTicketStore((s) => s.rescheduleTicket)
  const addNotification = useNotificationStore((s) => s.addNotification)
  const addToast = useToastStore((s) => s.addToast)
  const users = useUserStore((s) => s.users)

  const companyId = currentUser?.companyId || 'comp-abc'

  // Change 37: Advanced Follow-up Filters + Saved Presets
  const [selectedDate, setSelectedDate] = useState('')
  const [agentFilter, setAgentFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [slaFilter, setSlaFilter] = useState('all')
  const [presetName, setPresetName] = useState('')
  const [savedPresets, setSavedPresets] = useState(() => loadSavedPresets(companyId))

  // Change 39: Scheduled Follow-up Reminders
  const [noteDrafts, setNoteDrafts] = useState({})
  const [reminderDrafts, setReminderDrafts] = useState({})
  const [reminders, setReminders] = useState(() => loadReminders(companyId))

  // Change 40: Snooze & Reschedule state
  const [rescheduleTarget, setRescheduleTarget] = useState(null)
  const [rescheduleDateTime, setRescheduleDateTime] = useState('')
  const [activeTicketId, setActiveTicketId] = useState(null)

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const agents = useMemo(
    () =>
      companyUsers.filter((u) => {
        const r = normalizeRole(u.role, u.tier)
        return r === 'MANAGER' || isAgentRole(r)
      }),
    [companyUsers]
  )

  // Check due reminders periodically (Change 39)
  useEffect(() => {
    const checkDueReminders = () => {
      const nowMs = Date.now()
      let changed = false
      const next = { ...reminders }
      Object.entries(next).forEach(([tId, rem]) => {
        if (!rem || rem.triggered) return
        if (new Date(rem.at).getTime() <= nowMs) {
          changed = true
          next[tId] = { ...rem, triggered: true }
          addNotification({
            companyId,
            userId: currentUser?.id,
            ticketId: tId,
            category: 'Ticket Updates',
            title: `Follow-up Reminder: ${tId}`,
            message: rem.note || `Scheduled follow-up is due for ${tId}.`,
          })
          addToast({
            title: `Follow-up due: ${tId}`,
            message: rem.note || 'Scheduled follow-up reminder triggered.',
            type: 'info',
          })
        }
      })
      if (changed) {
        setReminders(next)
        try {
          localStorage.setItem(`${REMINDER_STORAGE_KEY}-${companyId}`, JSON.stringify(next))
        } catch {
          // ignore
        }
      }
    }
    checkDueReminders()
    const timer = setInterval(checkDueReminders, 15000)
    return () => clearInterval(timer)
  }, [reminders, companyId, currentUser?.id, addNotification, addToast])

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (selectedDate) {
        const refIso = t.dueAt || t.slaDeadline || t.createdAt
        const dayStr = refIso ? new Date(refIso).toISOString().slice(0, 10) : ''
        if (dayStr !== selectedDate) return false
      }
      if (agentFilter !== 'all' && t.assigneeId !== agentFilter) return false
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (slaFilter !== 'all') {
        const sla = getSlaStatus(t)
        if (sla.riskLevel !== slaFilter) return false
      }
      return true
    })
  }, [tickets, currentUser?.companyId, selectedDate, agentFilter, priorityFilter, statusFilter, slaFilter])

  const columns = useMemo(() => {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const todayEnd = new Date(todayStart)
    todayEnd.setHours(23, 59, 59, 999)

    const overdue = []
    const todayPending = []
    const holdTickets = []
    const completed = []

    filteredTickets.forEach((t) => {
      if (['resolved', 'closed'].includes(t.status)) {
        completed.push(t)
        return
      }
      if (t.status === 'on_hold') {
        holdTickets.push(t)
        return
      }
      const sla = getSlaStatus(t)
      if (sla.riskLevel === 'breached') {
        overdue.push(t)
        return
      }
      const refMs = new Date(t.dueAt || t.createdAt).getTime()
      if (refMs >= todayStart.getTime() && refMs <= todayEnd.getTime()) {
        todayPending.push(t)
      }
    })

    return [
      { key: 'overdue', title: 'OVERDUE', items: overdue, tone: 'text-rose-600' },
      { key: 'today', title: 'TODAY', items: todayPending, tone: 'text-amber-700' },
      { key: 'hold', title: 'HOLD TICKETS', items: holdTickets, tone: 'text-amber-700' },
      { key: 'completed', title: 'COMPLETED', items: completed, tone: 'text-emerald-700' },
    ]
  }, [filteredTickets])

  const persistPresets = (next) => {
    setSavedPresets(next)
    try {
      localStorage.setItem(`${PRESET_STORAGE_KEY}-${companyId}`, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const handleSavePreset = () => {
    const name = presetName.trim()
    if (!name) return
    const next = [
      ...savedPresets.filter((p) => p.name !== name),
      { name, selectedDate, agentFilter, priorityFilter, statusFilter, slaFilter },
    ]
    persistPresets(next)
    setPresetName('')
    addToast({ title: 'Filter preset saved', message: name, type: 'success' })
  }

  const handleApplyPreset = (p) => {
    setSelectedDate(p.selectedDate || '')
    setAgentFilter(p.agentFilter || 'all')
    setPriorityFilter(p.priorityFilter || 'all')
    setStatusFilter(p.statusFilter || 'all')
    setSlaFilter(p.slaFilter || 'all')
  }

  const handleClearFilters = () => {
    setSelectedDate('')
    setAgentFilter('all')
    setPriorityFilter('all')
    setStatusFilter('all')
    setSlaFilter('all')
  }

  const handleLogFollowUp = (e, ticketId) => {
    e.preventDefault()
    e.stopPropagation()
    const body = (noteDrafts[ticketId] || '').trim()
    const reminderAt = reminderDrafts[ticketId] || ''
    if (!body && !reminderAt) return
    if (!currentUser) return

    if (body) {
      addMessage(ticketId, { body, isInternal: true }, currentUser)
    }
    if (reminderAt) {
      const next = {
        ...reminders,
        [ticketId]: {
          at: new Date(reminderAt).toISOString(),
          note: body || `Follow-up scheduled for ${ticketId}`,
          triggered: false,
        },
      }
      setReminders(next)
      try {
        localStorage.setItem(`${REMINDER_STORAGE_KEY}-${companyId}`, JSON.stringify(next))
      } catch {
        // ignore
      }
      addToast({
        title: 'Follow-up reminder scheduled',
        message: `${ticketId} reminder set for ${formatDateTime(reminderAt)}`,
        type: 'success',
      })
    }
    setNoteDrafts((prev) => ({ ...prev, [ticketId]: '' }))
    setReminderDrafts((prev) => ({ ...prev, [ticketId]: '' }))
  }

  const handleSnooze = (e, ticket, hours) => {
    e.stopPropagation()
    const base = new Date(ticket.dueAt || Date.now()).getTime()
    const nextDue = new Date(Math.max(base, Date.now()) + hours * 3600000).toISOString()
    updateTicket(ticket.id, { dueAt: nextDue, snoozedUntil: nextDue })
    addToast({
      title: `Snoozed ${ticket.id}`,
      message: `Follow-up snoozed for ${hours}h until ${formatDateTime(nextDue)}`,
      type: 'info',
    })
  }

  const handleConfirmReschedule = (e) => {
    e.preventDefault()
    if (!rescheduleTarget || !rescheduleDateTime) return
    const dateKey = rescheduleDateTime.slice(0, 10)
    rescheduleTicket(rescheduleTarget.id, dateKey, currentUser)
    updateTicket(rescheduleTarget.id, { dueAt: new Date(rescheduleDateTime).toISOString() })
    setRescheduleTarget(null)
    setRescheduleDateTime('')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Customer Management <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Follow-ups</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Follow-ups</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track overdue tickets, today&apos;s pending tickets, hold tickets, and completed tickets
          </p>
        </div>

        {(selectedDate || agentFilter !== 'all' || priorityFilter !== 'all' || statusFilter !== 'all' || slaFilter !== 'all') && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            <X className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Advanced Follow-up Filters + Saved Presets (Change 37) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by assigned agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="all">All Agents</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="pending_customer">Pending Customer</option>
            <option value="on_hold">On Hold</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select
            aria-label="Filter by SLA status"
            value={slaFilter}
            onChange={(e) => setSlaFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          >
            <option value="all">All SLA States</option>
            <option value="breached">Breached / Overdue</option>
            <option value="warning">Nearly Breached</option>
            <option value="healthy">On Track</option>
          </select>
          <input
            type="date"
            aria-label="Filter follow-ups by date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
          />

          <div className="flex items-center gap-1.5 ml-auto">
            <input
              type="text"
              placeholder="Preset name..."
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs w-36"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              disabled={!presetName.trim()}
              className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5" />
              Save Filter
            </button>
          </div>
        </div>

        {savedPresets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500">Saved Filters:</span>
            {savedPresets.map((p) => (
              <div
                key={p.name}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700"
              >
                <button
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="font-medium hover:text-brand-700 cursor-pointer"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => persistPresets(savedPresets.filter((x) => x.name !== p.name))}
                  aria-label={`Delete preset ${p.name}`}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4-Column Board (Overdue / Today / Hold Tickets / Completed) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {columns.map((col) => (
          <div
            key={col.key}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 space-y-3 min-h-[420px] min-w-0 flex flex-col"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-slate-900">{col.title}</span>
                <Badge tone={col.key === 'overdue' ? 'rose' : col.key === 'completed' ? 'emerald' : 'slate'}>
                  {col.items.length}
                </Badge>
              </div>
            </div>

            {col.items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
                No {col.title.toLowerCase()} tickets
              </div>
            ) : (
              <div className="space-y-3 max-h-[560px] overflow-y-auto overflow-x-hidden pr-0.5 min-w-0">
                {col.items.map((t) => {
                  const cust = companyUsers.find((u) => u.id === t.customerId)
                  const sla = getSlaStatus(t)
                  const ticketReminder = reminders[t.id]
                  const ticketNotes = messages
                    .filter((m) => m.ticketId === t.id)
                    .slice(-2)
                    .reverse()
                  return (
                    <div
                      key={t.id}
                      onClick={() => setActiveTicketId(t.id)}
                      className={cn(
                        'rounded-xl border p-3.5 space-y-2.5 transition-colors cursor-pointer bg-white min-w-0 overflow-hidden',
                        sla.riskLevel === 'breached'
                          ? 'border-rose-300 bg-rose-50/30 hover:border-rose-400'
                          : sla.riskLevel === 'warning'
                          ? 'border-amber-300 bg-amber-50/30 hover:border-amber-400'
                          : 'border-slate-200 hover:border-brand-300'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-brand-700 whitespace-nowrap shrink-0">
                          {t.id}
                        </span>
                        <div className="flex items-center gap-1 flex-wrap justify-end min-w-0">
                          <StatusBadge status={t.status} />
                          <PriorityBadge priority={t.priority} />
                        </div>
                      </div>

                      <div className="text-sm font-semibold text-slate-900 leading-snug break-words">
                        {t.title}
                      </div>

                      {/* SLA Countdown Indicator (Change 38) */}
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          tone={
                            sla.riskLevel === 'breached'
                              ? 'rose'
                              : sla.riskLevel === 'warning'
                              ? 'amber'
                              : 'emerald'
                          }
                        >
                          <Clock className="w-3 h-3 mr-1 inline" />
                          {sla.remainingLabel}
                        </Badge>
                        {ticketReminder && !ticketReminder.triggered && (
                          <span className="text-[11px] font-medium text-brand-700 inline-flex items-center gap-1">
                            <Bell className="w-3 h-3" />
                            {formatDateTime(ticketReminder.at)}
                          </span>
                        )}
                      </div>

                      <div className={cn('text-[11px] font-medium flex items-center gap-1 min-w-0', col.tone)}>
                        {col.key === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {cust?.name || t.customerName || 'Customer'} · {formatRelativeTime(t.createdAt)}
                        </span>
                      </div>

                      {/* Snooze & Reschedule Actions (Change 40) */}
                      {!['resolved', 'closed'].includes(t.status) && (
                        <div
                          className="flex items-center gap-1.5 flex-wrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => handleSnooze(e, t, 2)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlarmClock className="w-3 h-3" />
                            Snooze 2h
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleSnooze(e, t, 24)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlarmClock className="w-3 h-3" />
                            +1d
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setRescheduleTarget(t)
                              setRescheduleDateTime(
                                new Date(t.dueAt || Date.now() + 86400000).toISOString().slice(0, 16)
                              )
                            }}
                            className="px-2 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-[11px] font-medium text-brand-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CalendarClock className="w-3 h-3" />
                            Reschedule
                          </button>
                        </div>
                      )}

                      {ticketNotes.length > 0 && (
                        <div className="pt-2 border-t border-dashed border-slate-200 space-y-1.5">
                          {ticketNotes.map((n) => (
                            <div key={n.id} className="text-[11px] text-slate-600 line-clamp-2 break-words">
                              <span className="font-semibold text-slate-800">{n.authorName}:</span>{' '}
                              {n.body}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add Follow-up Note + Scheduled Reminder (Change 39) */}
                      <form
                        onSubmit={(e) => handleLogFollowUp(e, t.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="space-y-1.5 pt-1 min-w-0"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <input
                            type="text"
                            value={noteDrafts[t.id] || ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Add follow-up note..."
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                          />
                          <button
                            type="submit"
                            className="px-3 h-8 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer shrink-0"
                          >
                            Log
                          </button>
                        </div>
                      </form>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Reschedule Modal (Change 40) */}
      {rescheduleTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => setRescheduleTarget(null)}
        >
          <form
            onSubmit={handleConfirmReschedule}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm p-5 space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Reschedule Follow-up — {rescheduleTarget.id}
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                New Due Date & Time
              </label>
              <input
                type="datetime-local"
                value={rescheduleDateTime}
                onChange={(e) => setRescheduleDateTime(e.target.value)}
                required
                className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      <TicketDrawer open={Boolean(activeTicketId)} ticketId={activeTicketId} onClose={() => setActiveTicketId(null)} />
    </div>
  )
}
