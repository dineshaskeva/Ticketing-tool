import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, Ticket } from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import { Badge, Button, PriorityBadge, SLARing, StatusBadge } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function AgentDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const approvals = useTicketStore((s) => s.approvals)
  const activityLog = useTicketStore((s) => s.activityLog)

  const [drawerTicketId, setDrawerTicketId] = useState(null)
  const isL1 = currentUser?.role === 'L1_AGENT'
  const basePath = isL1 ? '/l1' : '/l2'

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          (t.assigneeId === currentUser?.id || t.ownerAgentId === currentUser?.id)
      ),
    [tickets, currentUser]
  )

  const myPendingEscalations = useMemo(
    () =>
      approvals.filter(
        (a) =>
          a.companyId === currentUser?.companyId &&
          a.requestedBy === currentUser?.id &&
          a.status === 'pending'
      ).length,
    [approvals, currentUser]
  )

  const kpis = useMemo(() => {
    const byStatus = (st) => myTickets.filter((t) => t.status === st).length
    return [
      { label: isL1 ? 'Assigned L1 Tickets' : 'Assigned L2 Tickets', value: myTickets.length },
      { label: 'New', value: byStatus('new') },
      { label: 'To Do', value: byStatus('assigned') },
      { label: 'In Progress', value: byStatus('in_progress') },
      { label: 'On Hold', value: byStatus('on_hold') },
      { label: isL1 ? 'Pending Escalation' : 'Pending Handoff', value: myPendingEscalations },
      { label: 'Completed', value: myTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length },
    ]
  }, [myTickets, myPendingEscalations, isL1])

  const priorityDist = useMemo(
    () =>
      ['critical', 'high', 'medium', 'low'].map((p) => ({
        priority: p,
        count: myTickets.filter((t) => t.priority === p).length,
      })),
    [myTickets]
  )

  const slaWatchlist = useMemo(
    () =>
      myTickets
        .filter((t) => !['resolved', 'closed'].includes(t.status))
        .sort((a, b) => getSlaStatus(a).remainingMs - getSlaStatus(b).remainingMs)
        .slice(0, 5),
    [myTickets]
  )

  const recentActivities = useMemo(() => {
    const myIds = new Set(myTickets.map((t) => t.id))
    return activityLog
      .filter((a) => a.companyId === currentUser?.companyId && (a.actorId === currentUser?.id || myIds.has(a.ticketId)))
      .slice(0, 5)
  }, [activityLog, myTickets, currentUser])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {isL1 ? 'L1 Support Agent Dashboard' : 'L2 Support Agent Dashboard'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live overview of your assigned tickets, SLA deadlines, and {isL1 ? 'L2 escalations' : 'L1 handoffs'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate(isL1 ? '/l1/escalations' : '/l2/handoff')}>
            {isL1 ? 'Escalation / Handoff' : 'L2-to-L1 Handoff'}
          </Button>
          <Button size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate(`${basePath}/tickets`)}>
            My Tickets
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
            <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Priority Distribution & SLA Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Ticket className="w-4 h-4 text-brand-600" /> Priority Distribution
          </h2>
          <div className="space-y-2">
            {priorityDist.map((p) => (
              <div key={p.priority} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs">
                <PriorityBadge priority={p.priority} />
                <span className="font-bold text-slate-900">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" /> Active SLA Watchlist
            </h2>
            <Badge tone="sky">{slaWatchlist.length} open</Badge>
          </div>
          {slaWatchlist.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
              No open tickets in your queue.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {slaWatchlist.map((tk) => (
                <div
                  key={tk.id}
                  onClick={() => setDrawerTicketId(tk.id)}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-brand-700">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="text-sm font-medium text-slate-900 truncate mt-0.5">{tk.title}</div>
                  </div>
                  <SLARing ticket={tk} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 text-base font-semibold text-slate-900">
          Recent Activities
        </div>
        {recentActivities.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">No recent activities recorded.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {recentActivities.map((a) => (
              <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-slate-900">{a.ticketId ? `${a.ticketId}: ` : ''}</span>
                  <span className="text-slate-700">{a.action}</span>
                </div>
                <span className="text-slate-400 whitespace-nowrap">{formatRelativeTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
