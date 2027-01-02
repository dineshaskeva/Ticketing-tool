import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Clock, Inbox, ListTodo, PauseCircle, Ticket, Timer } from 'lucide-react'
import { TicketDrawer } from '@/components/elements/TicketDrawer'
import {
  Badge,
  Button,
  PriorityBadge,
  SLARing,
  StatCard,
  StatusBadge,
  WelcomeBanner,
} from '@/components/elements'
import { useSelector } from 'react-redux'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function MyWorkDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const approvals = useSelector((s) => s.tickets.approvals)
  const activityLog = useSelector((s) => s.tickets.activityLog)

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
      { label: 'New', value: byStatus('new'), icon: Inbox, tone: 'sky' },
      { label: 'To Do', value: byStatus('assigned'), icon: ListTodo, tone: 'violet' },
      { label: 'In Progress', value: byStatus('in_progress'), icon: Timer, tone: 'amber' },
      { label: 'On Hold', value: byStatus('on_hold'), icon: PauseCircle, tone: 'orange' },
      {
        label: 'Completed',
        value: myTickets.filter((t) => ['resolved', 'closed'].includes(t.status)).length,
        icon: CheckCircle2,
        tone: 'emerald',
      },
    ]
  }, [myTickets])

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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            {isL1 ? 'L1 Support Agent Dashboard' : 'L2 Support Agent Dashboard'}
          </h1>
          <p className="text-body text-muted mt-0-5">
            Live overview of your assigned tickets, SLA deadlines, and {isL1 ? 'L2 escalations' : 'L1 handoffs'}
          </p>
        </div>
        <div className="row gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate(isL1 ? '/l1/escalations' : '/l2/handoff')}>
            {isL1 ? 'Escalation / Handoff' : 'L2-to-L1 Handoff'}
          </Button>
          <Button
            size="sm"
            rightIcon={<ArrowRight className="icon-sm" />}
            onClick={() => navigate(`${basePath}/tickets`)}
          >
            My Tickets
          </Button>
        </div>
      </div>

      <WelcomeBanner
        message="here is your work queue"
        stats={[
          { label: isL1 ? 'Assigned L1 tickets' : 'Assigned L2 tickets', value: myTickets.length },
          { label: isL1 ? 'Pending escalation' : 'Pending handoff', value: myPendingEscalations },
        ]}
      />

      {/* KPIs */}
      <div className="compact-stat-grid">
        {kpis.map(({ icon: Icon, ...k }, index) => (
          <StatCard
            key={k.label}
            title={k.label}
            value={k.value}
            tone={k.tone}
            icon={<Icon className="icon-md" />}
            index={index}
          />
        ))}
      </div>

      {/* Priority Distribution & SLA Status */}
      <div className="grid-1 gap-5 dashboard-grid-tight">
        <div className="stack-sm p-5-bg-surface-shadow rounded-3-border agent-dashboard-priority-distribution-card">
          <h2 className="row text-large text-semibold text-strong-2 gap-2">
            <Ticket className="icon-md text-primary" /> Priority Distribution
          </h2>
          <div className="stack-xs">
            {priorityDist.map((p) => (
              <div key={p.priority} className="row text-small between p-2-5 bg-surface-muted agent-dashboard-count-panel">
                <PriorityBadge priority={p.priority} />
                <span className="bold text-strong-2">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>
        </div>

        <div className="table-card-small agent-dashboard-active-sla-watchlist-box">
          <div className="row between border-bottom-light p-4x5">
            <h2 className="row text-large text-semibold text-strong-2 gap-2">
              <Clock className="icon-md text-warning-600" /> Active SLA Watchlist
            </h2>
            <Badge tone="sky">{slaWatchlist.length} open</Badge>
          </div>
          {slaWatchlist.length === 0 ? (
            <div className="text-center-muted text-small p-8">
              <CheckCircle2 className="icon-xl mb-1 push-right-mr-auto agent-dashboard-check-circle2-icon" />
              No open tickets in your queue.
            </div>
          ) : (
            <div className="divided-list">
              {slaWatchlist.map((tk) => (
                <div
                  key={tk.id}
                  onClick={() => setDrawerTicketId(tk.id)}
                  className="row between gap-3 p-3x5 clickable agent-dashboard-drawer-ticket-id-bar"
                >
                  <div className="can-shrink">
                    <div className="row text-small gap-2">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="clip-medium-strong text-body mt-0-5">{tk.title}</div>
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
        <div className="text-large text-semibold border-bottom-light p-4x5 text-strong-2">
          Recent Activities
        </div>
        {recentActivities.length === 0 ? (
          <div className="text-center-muted text-small p-6">No recent activities recorded.</div>
        ) : (
          <div className="divided-list text-small">
            {recentActivities.map((a) => (
              <div key={a.id} className="row between gap-3 p-3x5">
                <div>
                  <span className="text-semibold text-strong-2">{a.ticketId ? `${a.ticketId}: ` : ''}</span>
                  <span className="text-body-2">{a.action}</span>
                </div>
                <span className="text-faint nowrap">{formatRelativeTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <TicketDrawer ticketId={drawerTicketId} open={Boolean(drawerTicketId)} onClose={() => setDrawerTicketId(null)} />
    </div>
  )
}
