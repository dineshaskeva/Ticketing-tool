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
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isL1 ? 'L1 Support Agent Dashboard' : 'L2 Support Agent Dashboard'}
          </h1>
          <p className="page-subtitle">
            Live overview of your assigned tickets, SLA deadlines, and {isL1 ? 'L2 escalations' : 'L1 handoffs'}
          </p>
        </div>
        <div className="row">
          <Button variant="secondary" size="sm" onClick={() => navigate(isL1 ? '/l1/escalations' : '/l2/handoff')}>
            {isL1 ? 'Escalation / Handoff' : 'L2-to-L1 Handoff'}
          </Button>
          <Button size="sm" rightIcon={<ArrowRight className="icon-sm" />} onClick={() => navigate(`${basePath}/tickets`)}>
            My Tickets
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="agent-dashboard-grid">
        {kpis.map((k) => (
          <div key={k.label} className="agent-dashboard-label-card">
            <div className="text-tiny-semibold-muted">{k.label}</div>
            <div className="agent-dashboard-value-text">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Priority Distribution & SLA Status */}
      <div className="dashboard-grid-tight">
        <div className="agent-dashboard-priority-distribution-card">
          <h2 className="agent-dashboard-priority-distribution-heading">
            <Ticket className="icon-md-primary" /> Priority Distribution
          </h2>
          <div className="stack-xs">
            {priorityDist.map((p) => (
              <div key={p.priority} className="agent-dashboard-count-panel">
                <PriorityBadge priority={p.priority} />
                <span className="text-bold-strong">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>
        </div>

        <div className="agent-dashboard-active-sla-watchlist-box">
          <div className="agent-dashboard-active-sla-watchlist-bar">
            <h2 className="agent-dashboard-priority-distribution-heading">
              <Clock className="icon-md-warning" /> Active SLA Watchlist
            </h2>
            <Badge tone="sky">{slaWatchlist.length} open</Badge>
          </div>
          {slaWatchlist.length === 0 ? (
            <div className="empty-message-compact">
              <CheckCircle2 className="agent-dashboard-check-circle2-icon" />
              No open tickets in your queue.
            </div>
          ) : (
            <div className="divided-list">
              {slaWatchlist.map((tk) => (
                <div
                  key={tk.id}
                  onClick={() => setDrawerTicketId(tk.id)}
                  className="agent-dashboard-drawer-ticket-id-bar"
                >
                  <div className="can-shrink">
                    <div className="row-small-text">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="agent-dashboard-title-text">{tk.title}</div>
                  </div>
                  <SLARing ticket={tk} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activities */}
      <div className="table-card-small">
        <div className="agent-dashboard-recent-activities-text">
          Recent Activities
        </div>
        {recentActivities.length === 0 ? (
          <div className="agent-dashboard-recent-activities-recorded-text">No recent activities recorded.</div>
        ) : (
          <div className="table-body">
            {recentActivities.map((a) => (
              <div key={a.id} className="agent-dashboard-action-bar">
                <div>
                  <span className="text-semibold-strong">{a.ticketId ? `${a.ticketId}: ` : ''}</span>
                  <span className="text-body">{a.action}</span>
                </div>
                <span className="agent-dashboard-label">{formatRelativeTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
