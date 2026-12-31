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
      { key: 'overdue', title: 'OVERDUE', items: overdue, tone: 'text-danger' },
      { key: 'today', title: 'TODAY', items: todayPending, tone: 'text-warning-dark' },
      { key: 'hold', title: 'HOLD TICKETS', items: holdTickets, tone: 'text-warning-dark' },
      { key: 'completed', title: 'COMPLETED', items: completed, tone: 'text-success-dark' },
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
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Customer Management <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Follow-ups</span>
          </div>
          <h1 className="page-title">Follow-ups</h1>
          <p className="page-subtitle">
            Track overdue tickets, today&apos;s pending tickets, hold tickets, and completed tickets
          </p>
        </div>

        {(selectedDate || agentFilter !== 'all' || priorityFilter !== 'all' || statusFilter !== 'all' || slaFilter !== 'all') && (
          <button
            type="button"
            onClick={handleClearFilters}
            className="customer-follow-ups-clear-filters-button"
          >
            <X className="icon-sm" />
            Reset Filters
          </button>
        )}
      </div>

      {/* Advanced Follow-up Filters + Saved Presets (Change 37) */}
      <div className="customer-follow-ups-agents-card">
        <div className="wrap-row">
          <select
            aria-label="Filter by assigned agent"
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="filter-select"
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
            className="filter-select"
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
            className="filter-select"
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
            className="filter-select"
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
            className="filter-select"
          />

          <div className="customer-follow-ups-save-filter-row">
            <input
              type="text"
              placeholder="Preset name..."
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              className="customer-follow-ups-preset-name-input"
            />
            <button
              type="button"
              onClick={handleSavePreset}
              disabled={!presetName.trim()}
              className="customer-follow-ups-save-preset-button"
            >
              <Bookmark className="icon-sm" />
              Save Filter
            </button>
          </div>
        </div>

        {savedPresets.length > 0 && (
          <div className="customer-follow-ups-saved-filters-row">
            <span className="text-tiny-semibold-muted">Saved Filters:</span>
            {savedPresets.map((p) => (
              <div
                key={p.name}
                className="customer-follow-ups-name-box"
              >
                <button
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className="customer-follow-ups-apply-preset-button"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => persistPresets(savedPresets.filter((x) => x.name !== p.name))}
                  aria-label={`Delete preset ${p.name}`}
                  className="delete-button"
                >
                  <Trash2 className="icon-xs" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4-Column Board (Overdue / Today / Hold Tickets / Completed) */}
      <div className="customer-follow-ups-grid">
        {columns.map((col) => (
          <div
            key={col.key}
            className="customer-follow-ups-title-card"
          >
            <div className="customer-follow-ups-title-bar">
              <div className="row">
                <span className="customer-follow-ups-title-label">{col.title}</span>
                <Badge tone={col.key === 'overdue' ? 'rose' : col.key === 'completed' ? 'emerald' : 'slate'}>
                  {col.items.length}
                </Badge>
              </div>
            </div>

            {col.items.length === 0 ? (
              <div className="customer-follow-ups-panel">
                No {col.title.toLowerCase()} tickets
              </div>
            ) : (
              <div className="customer-follow-ups-stack">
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
                        'customer-follow-ups-active-ticket-id-card',
                        sla.riskLevel === 'breached'
                          ? 'customer-follow-ups-active-ticket-id-card-breached'
                          : sla.riskLevel === 'warning'
                          ? 'customer-follow-ups-active-ticket-id-card-warning'
                          : 'customer-follow-ups-active-ticket-id-card-not-warning'
                      )}
                    >
                      <div className="customer-follow-ups-id-bar">
                        <span className="customer-follow-ups-id-label">
                          {t.id}
                        </span>
                        <div className="customer-follow-ups-actions">
                          <StatusBadge status={t.status} />
                          <PriorityBadge priority={t.priority} />
                        </div>
                      </div>

                      <div className="customer-follow-ups-title-text">
                        {t.title}
                      </div>

                      {/* SLA Countdown Indicator (Change 38) */}
                      <div className="bar-gap">
                        <Badge
                          tone={
                            sla.riskLevel === 'breached'
                              ? 'rose'
                              : sla.riskLevel === 'warning'
                              ? 'amber'
                              : 'emerald'
                          }
                        >
                          <Clock className="icon-xs-inline" />
                          {sla.remainingLabel}
                        </Badge>
                        {ticketReminder && !ticketReminder.triggered && (
                          <span className="customer-follow-ups-label">
                            <Bell className="icon-xs" />
                            {formatDateTime(ticketReminder.at)}
                          </span>
                        )}
                      </div>

                      <div className={cn('customer-follow-ups-row', col.tone)}>
                        {col.key === 'completed' ? (
                          <CheckCircle2 className="icon-sm-fixed" />
                        ) : (
                          <Clock className="icon-sm-fixed" />
                        )}
                        <span className="ellipsis">
                          {cust?.name || t.customerName || 'Customer'} · {formatRelativeTime(t.createdAt)}
                        </span>
                      </div>

                      {/* Snooze & Reschedule Actions (Change 40) */}
                      {!['resolved', 'closed'].includes(t.status) && (
                        <div
                          className="wrap-row-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={(e) => handleSnooze(e, t, 2)}
                            className="customer-follow-ups-snooze-button"
                          >
                            <AlarmClock className="icon-xs" />
                            Snooze 2h
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleSnooze(e, t, 24)}
                            className="customer-follow-ups-snooze-button"
                          >
                            <AlarmClock className="icon-xs" />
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
                            className="customer-follow-ups-reschedule-button"
                          >
                            <CalendarClock className="icon-xs" />
                            Reschedule
                          </button>
                        </div>
                      )}

                      {ticketNotes.length > 0 && (
                        <div className="customer-follow-ups-stack-2">
                          {ticketNotes.map((n) => (
                            <div key={n.id} className="customer-follow-ups-body-text">
                              <span className="text-semibold-title">{n.authorName}:</span>{' '}
                              {n.body}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add Follow-up Note + Scheduled Reminder (Change 39) */}
                      <form
                        onSubmit={(e) => handleLogFollowUp(e, t.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="customer-follow-ups-log-form"
                      >
                        <div className="customer-follow-ups-log-row">
                          <input
                            type="text"
                            value={noteDrafts[t.id] || ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                            }
                            placeholder="Add follow-up note..."
                            className="customer-follow-ups-add-follow-up-input"
                          />
                          <button
                            type="submit"
                            className="customer-follow-ups-log-button"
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
          className="customer-follow-ups-reschedule-target-backdrop"
          onClick={() => setRescheduleTarget(null)}
        >
          <form
            onSubmit={handleConfirmReschedule}
            onClick={(e) => e.stopPropagation()}
            className="customer-follow-ups-reschedule-follow-up-form"
          >
            <h3 className="card-title">
              Reschedule Follow-up — {rescheduleTarget.id}
            </h3>
            <div>
              <label className="customer-follow-ups-new-due-date-field-label">
                New Due Date & Time
              </label>
              <input
                type="datetime-local"
                value={rescheduleDateTime}
                onChange={(e) => setRescheduleDateTime(e.target.value)}
                required
                className="customer-follow-ups-reschedule-date-time-input"
              />
            </div>
            <div className="form-actions">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="customer-follow-ups-reschedule-target-button"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="customer-follow-ups-save-schedule-button"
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
