import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, X } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import { Badge, PriorityBadge, StatusBadge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { formatRelativeTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

export default function CustomerFollowUpsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const addMessage = useTicketStore((s) => s.addMessage)
  const users = useUserStore((s) => s.users)

  const [selectedDate, setSelectedDate] = useState('')
  const [noteDrafts, setNoteDrafts] = useState({})
  const [activeTicketId, setActiveTicketId] = useState(null)

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (t.companyId !== currentUser?.companyId) return false
      if (selectedDate) {
        const refIso = t.dueAt || t.slaDeadline || t.createdAt
        const dayStr = refIso ? new Date(refIso).toISOString().slice(0, 10) : ''
        if (dayStr !== selectedDate) return false
      }
      return true
    })
  }, [tickets, currentUser?.companyId, selectedDate])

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

  const handleLogFollowUp = (e, ticketId) => {
    e.preventDefault()
    e.stopPropagation()
    const body = (noteDrafts[ticketId] || '').trim()
    if (!body || !currentUser) return
    addMessage(ticketId, { body, isInternal: true }, currentUser)
    setNoteDrafts((prev) => ({ ...prev, [ticketId]: '' }))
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

        {/* Calendar Date Filter */}
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3 py-1.5 shadow-sm self-start sm:self-auto">
          <input
            type="date"
            aria-label="Filter follow-ups by date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="text-xs font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
          />
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate('')}
              aria-label="Clear date filter"
              className="p-0.5 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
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
                  const ticketNotes = messages
                    .filter((m) => m.ticketId === t.id)
                    .slice(-2)
                    .reverse()
                  return (
                    <div
                      key={t.id}
                      onClick={() => setActiveTicketId(t.id)}
                      className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 hover:border-brand-300 transition-colors cursor-pointer bg-white min-w-0 overflow-hidden"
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

                      <form
                        onSubmit={(e) => handleLogFollowUp(e, t.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="flex items-center gap-1.5 pt-1 min-w-0"
                      >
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
                      </form>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      <TicketDrawer open={Boolean(activeTicketId)} ticketId={activeTicketId} onClose={() => setActiveTicketId(null)} />
    </div>
  )
}
