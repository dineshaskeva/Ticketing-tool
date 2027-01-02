import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CheckSquare,
  Clock,
  Code2,
  Eye,
  Inbox,
  ListTodo,
  PauseCircle,
  ShieldCheck,
  Timer,
} from 'lucide-react'
import { TicketDrawer } from '@/components/elements/TicketDrawer'
import {
  Badge,
  Button,
  EmptyState,
  PriorityBadge,
  Select,
  SLARing,
  StatCard,
  StatusBadge,
  WelcomeBanner,
} from '@/components/elements'
import { ticketService } from '@/services/ticketService'
import { useDispatch, useSelector } from 'react-redux'
import { assignTicket } from '@/redux/slices/ticketsSlice'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function TeamDashboardPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const approvals = useSelector((s) => s.tickets.approvals)
  const activityLog = useSelector((s) => s.tickets.activityLog)
  const users = useSelector((s) => s.users.users)

  const [dateFilter, setDateFilter] = useState('all')
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  const companyTickets = useMemo(() => {
    const base = tickets.filter((t) => t.companyId === currentUser?.companyId)
    if (dateFilter === 'all') return base
    const now = Date.now()
    const days = dateFilter === 'today' ? 1 : dateFilter === '7d' ? 7 : 30
    const cutoff = now - days * 86400000
    return base.filter((t) => new Date(t.createdAt).getTime() >= cutoff)
  }, [tickets, currentUser?.companyId, dateFilter])

  const kpis = useMemo(() => {
    const countBy = (st) => companyTickets.filter((t) => t.status === st).length
    const activeOpen = companyTickets.filter((t) => !['resolved', 'closed'].includes(t.status))
    const overdue = activeOpen.filter((t) => t.status !== 'on_hold' && getSlaStatus(t).breached).length
    const slaAtRisk = activeOpen.filter((t) => {
      if (t.status === 'on_hold') return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'critical' || riskLevel === 'warning'
    }).length

    return {
      breached: overdue,
      cards: [
        { label: 'New Tickets', value: countBy('new'), icon: Inbox, tone: 'sky' },
        { label: 'To Do', value: countBy('assigned'), icon: ListTodo, tone: 'violet' },
        { label: 'In Progress', value: countBy('in_progress'), icon: Timer, tone: 'amber' },
        { label: 'On Hold', value: countBy('on_hold'), icon: PauseCircle, tone: 'orange' },
        { label: 'Approval Pending', value: countBy('approval'), icon: ShieldCheck, tone: 'violet' },
        { label: 'With Developer', value: countBy('jira_dev'), icon: Code2, tone: 'sky' },
        { label: 'Review', value: countBy('resolved'), icon: Eye, tone: 'green' },
        { label: 'Completed', value: countBy('closed'), icon: CheckCircle2, tone: 'emerald' },
        { label: 'Overdue Tickets', value: overdue, icon: AlertTriangle, tone: 'rose' },
        { label: 'SLA At Risk', value: slaAtRisk, icon: Clock, tone: 'amber' },
      ],
    }
  }, [companyTickets])

  const l1Loads = useMemo(
    () =>
      currentUser
        ? ticketService.getAgentLoads(users, tickets, currentUser.companyId, { tierFilter: 'L1' })
        : [],
    [users, tickets, currentUser]
  )

  const l2Loads = useMemo(
    () =>
      currentUser
        ? ticketService.getAgentLoads(users, tickets, currentUser.companyId, { tierFilter: 'L2' })
        : [],
    [users, tickets, currentUser]
  )

  const workloadChartData = useMemo(
    () =>
      [...l1Loads, ...l2Loads].map(({ agent, openCount }) => ({
        name: `${agent.name.split(' ')[0]} (${agent.tier || 'L2'})`,
        open: openCount,
      })),
    [l1Loads, l2Loads]
  )

  const priorityDist = useMemo(
    () =>
      ['critical', 'high', 'medium', 'low'].map((p) => ({
        priority: p,
        count: companyTickets.filter((t) => t.priority === p).length,
      })),
    [companyTickets]
  )

  const pendingApprovals = useMemo(
    () =>
      approvals.filter((a) => a.companyId === currentUser?.companyId && a.status === 'pending'),
    [approvals, currentUser?.companyId]
  )

  const needsAttention = useMemo(
    () =>
      companyTickets
        .filter((t) => {
          if (['resolved', 'closed'].includes(t.status)) return false
          const { riskLevel } = getSlaStatus(t)
          return t.status === 'new' || riskLevel === 'critical' || riskLevel === 'breached' || riskLevel === 'warning'
        })
        .sort((a, b) => getSlaStatus(a).remainingMs - getSlaStatus(b).remainingMs)
        .slice(0, 6),
    [companyTickets]
  )

  const recentActivity = useMemo(
    () =>
      activityLog
        .filter((a) => a.companyId === currentUser?.companyId)
        .slice(0, 6),
    [activityLog, currentUser?.companyId]
  )

  const allAgents = useMemo(() => [...l1Loads, ...l2Loads], [l1Loads, l2Loads])

  return (
    <div className="stack-xl">
      {/* Header + Date Filter */}
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">Manager Operations Dashboard</h1>
          <p className="text-body text-muted mt-0-5">
            Tenant-scoped ticket lifecycle, SLA health, L1/L2 workload, and escalation approvals
          </p>
        </div>
        <div className="row gap-2-5">
          <Select
            bare
            size="small"
            aria-label="Dashboard date range"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </Select>
          <Button size="sm" rightIcon={<ArrowRight className="icon-sm" />} onClick={() => navigate('/manager/tickets')}>
            Ticket Queue
          </Button>
        </div>
      </div>

      <WelcomeBanner
        message="here is how your team is doing"
        stats={[
          { label: 'Total tickets', value: companyTickets.length },
          { label: 'SLA breached', value: kpis.breached },
        ]}
      />

      {/* Live KPI cards */}
      <div className="compact-stat-grid">
        {kpis.cards.map(({ icon: Icon, ...k }, index) => (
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

      {/* Workload Chart & Priority Distribution */}
      <div className="grid-1 gap-5 dashboard-grid-tight">
        <div className="p-5-bg-surface-shadow rounded-3-border manager-dashboard-l1-l2-agent-card">
          <div className="row between mb-4">
            <div>
              <h2 className="text-large text-semibold text-strong-2">L1 &amp; L2 Agent Workload</h2>
              <p className="text-small text-muted">
                L1 Agents: {l1Loads.length} · L2 Agents: {l2Loads.length} (live open ticket counts)
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/manager/team')}>
              Team Management
            </Button>
          </div>
          <div className="manager-dashboard-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <RechartsTooltip />
                <Bar dataKey="open" name="Open Tickets" fill="var(--primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="stack-md p-5-bg-surface-shadow rounded-3-border manager-dashboard-priority-distribution-card">
          <h2 className="text-large text-semibold text-strong-2">Priority Distribution</h2>
          <div className="stack-sm-tight">
            {priorityDist.map((p) => (
              <div key={p.priority} className="row text-small between p-2-5 bg-surface-muted manager-dashboard-count-panel">
                <PriorityBadge priority={p.priority} />
                <span className="bold-tabular-strong">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>

          <div className="stack-xs pt-3-border-top-light">
            <div className="row between">
              <span className="row text-small text-semibold-title gap-1-5">
                <CheckSquare className="icon-sm text-primary" /> Pending Escalations
              </span>
              <Badge tone={pendingApprovals.length > 0 ? 'amber' : 'emerald'}>
                {pendingApprovals.length}
              </Badge>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="full-width"
              onClick={() => navigate('/manager/escalations')}
            >
              Review Approvals Queue
            </Button>
          </div>
        </div>
      </div>

      {/* SLA Attention & Recent Activity */}
      <div className="grid-1 gap-5 dashboard-grid-tight">
        <div className="table-card-small manager-dashboard-tickets-approaching-sla-box">
          <div className="row between border-bottom-light p-4x5">
            <div>
              <h2 className="row text-large gap-1-5 text-semibold text-strong-2">
                <AlertTriangle className="icon-md text-warning-600" /> Tickets Approaching SLA / Unassigned
              </h2>
              <p className="text-small text-muted">Assign directly to an eligible L1 or L2 agent</p>
            </div>
          </div>
          {needsAttention.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<CheckCircle2 className="icon-2xl" />} title="All SLAs healthy" description="No unassigned or SLA at-risk tickets." />
            </div>
          ) : (
            <div className="divided-list">
              {needsAttention.map((tk) => (
                <div key={tk.id} className="row hover-bg-surface-muted-70 between gap-3 wrap manager-dashboard-id-bar">
                  <div className="clickable can-shrink" onClick={() => setDrawerTicketId(tk.id)}>
                    <div className="row text-small gap-2">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="clip-medium-strong text-body mt-0-5">{tk.title}</div>
                  </div>
                  <div className="row no-shrink-gap-2">
                    <SLARing ticket={tk} />
                    <Select
                      aria-label={`Assign ${tk.id}`}
                      value={tk.assigneeId || ''}
                      onChange={(e) => {
                        if (e.target.value) dispatch(assignTicket(tk.id, e.target.value, currentUser))
                      }}
                      options={[
                        { value: '', label: 'Assign...' },
                        ...allAgents.map(({ agent, openCount }) => ({
                          value: agent.id,
                          label: `${agent.name} (${agent.tier || 'L2'} · ${openCount})`,
                        })),
                      ]}
                      className="manager-dashboard-select"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="table-card-small manager-dashboard-recent-ticket-activities-box">
          <div className="row between border-bottom-light p-4x5">
            <h2 className="text-large text-semibold text-strong-2">Recent Ticket Activities</h2>
            <Button
              variant="plain"
              onClick={() => navigate('/manager/audit')}
              className="text-small text-semibold clickable text-primary-dark"
            >
              Audit Log
            </Button>
          </div>
          {recentActivity.length === 0 ? (
            <div className="text-center-muted text-small p-8">No recent ticket activities recorded.</div>
          ) : (
            <div className="divided-list text-small">
              {recentActivity.map((act) => (
                <div key={act.id} className="p-3x5">
                  <div className="text-semibold text-strong-2">
                    {act.ticketId ? `${act.ticketId}: ` : ''}{act.action}
                  </div>
                  <div className="text-muted mt-0-5">
                    {act.actorName} · {formatRelativeTime(act.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <TicketDrawer
        ticketId={drawerTicketId}
        open={Boolean(drawerTicketId)}
        onClose={() => setDrawerTicketId(null)}
      />
    </div>
  )
}
