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
} from 'lucide-react'
import { TicketDrawer } from '@/components/modals/TicketDrawer'
import {
  Badge,
  Button,
  EmptyState,
  PriorityBadge,
  Select,
  SLARing,
  StatusBadge,
} from '@/components/ui'
import { ticketService } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

export default function ManagerDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const approvals = useTicketStore((s) => s.approvals)
  const activityLog = useTicketStore((s) => s.activityLog)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const users = useUserStore((s) => s.users)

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

    return [
      { label: 'Total Tickets', value: companyTickets.length, tone: 'text-strong' },
      { label: 'New Tickets', value: countBy('new'), tone: 'manager-dashboard-new-tickets-tone' },
      { label: 'To Do', value: countBy('assigned'), tone: 'manager-dashboard-do-tone' },
      { label: 'In Progress', value: countBy('in_progress'), tone: 'text-warning-dark' },
      { label: 'On Hold', value: countBy('on_hold'), tone: 'manager-dashboard-hold-tone' },
      { label: 'Approval Pending', value: countBy('approval'), tone: 'manager-dashboard-approval-pending-tone' },
      { label: 'With Developer', value: countBy('jira_dev'), tone: 'manager-dashboard-developer-tone' },
      { label: 'Review', value: countBy('resolved'), tone: 'text-success-dark' },
      { label: 'Completed', value: countBy('closed'), tone: 'manager-dashboard-completed-tone' },
      { label: 'Overdue Tickets', value: overdue, tone: 'text-danger-dark' },
      { label: 'SLA Breached', value: overdue, tone: 'text-danger-dark' },
      { label: 'SLA At Risk', value: slaAtRisk, tone: 'text-warning-dark' },
    ]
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
      <div className="page-header">
        <div>
          <h1 className="page-title">Manager Operations Dashboard</h1>
          <p className="page-subtitle">
            Tenant-scoped ticket lifecycle, SLA health, L1/L2 workload, and escalation approvals
          </p>
        </div>
        <div className="row-md">
          <select
            aria-label="Dashboard date range"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="manager-dashboard-date-range-select"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <Button size="sm" rightIcon={<ArrowRight className="icon-sm" />} onClick={() => navigate('/manager/tickets')}>
            Ticket Queue
          </Button>
        </div>
      </div>

      {/* 12 Live KPI Cards */}
      <div className="manager-dashboard-grid">
        {kpis.map((k) => (
          <div key={k.label} className="manager-dashboard-label-card">
            <div className="text-tiny-semibold-muted">{k.label}</div>
            <div className={`manager-dashboard-value-text ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Workload Chart & Priority Distribution */}
      <div className="dashboard-grid-tight">
        <div className="manager-dashboard-l1-l2-agent-card">
          <div className="manager-dashboard-l1-l2-agent-bar">
            <div>
              <h2 className="section-title-soft">L1 &amp; L2 Agent Workload</h2>
              <p className="text-small-muted">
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
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <RechartsTooltip />
                <Bar dataKey="open" name="Open Tickets" fill="#28a735" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="manager-dashboard-priority-distribution-card">
          <h2 className="section-title-soft">Priority Distribution</h2>
          <div className="stack-sm-tight">
            {priorityDist.map((p) => (
              <div key={p.priority} className="manager-dashboard-count-panel">
                <PriorityBadge priority={p.priority} />
                <span className="manager-dashboard-count-label">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>

          <div className="manager-dashboard-pending-escalations-stack">
            <div className="bar">
              <span className="manager-dashboard-pending-escalations-label">
                <CheckSquare className="icon-sm-primary" /> Pending Escalations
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
      <div className="dashboard-grid-tight">
        <div className="manager-dashboard-tickets-approaching-sla-box">
          <div className="manager-dashboard-tickets-approaching-sla-bar">
            <div>
              <h2 className="manager-dashboard-tickets-approaching-sla-heading">
                <AlertTriangle className="icon-md-warning" /> Tickets Approaching SLA / Unassigned
              </h2>
              <p className="text-small-muted">Assign directly to an eligible L1 or L2 agent</p>
            </div>
          </div>
          {needsAttention.length === 0 ? (
            <div className="manager-dashboard-block-2">
              <EmptyState icon={<CheckCircle2 className="icon-2xl" />} title="All SLAs healthy" description="No unassigned or SLA at-risk tickets." />
            </div>
          ) : (
            <div className="divided-list">
              {needsAttention.map((tk) => (
                <div key={tk.id} className="manager-dashboard-id-bar">
                  <div className="manager-dashboard-drawer-ticket-id-block" onClick={() => setDrawerTicketId(tk.id)}>
                    <div className="row-small-text">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="manager-dashboard-title-text">{tk.title}</div>
                  </div>
                  <div className="row-fixed">
                    <SLARing ticket={tk} />
                    <Select
                      aria-label={`Assign ${tk.id}`}
                      value={tk.assigneeId || ''}
                      onChange={(e) => {
                        if (e.target.value) assignTicket(tk.id, e.target.value, currentUser)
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

        <div className="manager-dashboard-recent-ticket-activities-box">
          <div className="manager-dashboard-tickets-approaching-sla-bar">
            <h2 className="section-title-soft">Recent Ticket Activities</h2>
            <button
              type="button"
              onClick={() => navigate('/manager/audit')}
              className="manager-dashboard-navigate-button"
            >
              Audit Log
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <div className="empty-message-compact">No recent ticket activities recorded.</div>
          ) : (
            <div className="table-body">
              {recentActivity.map((act) => (
                <div key={act.id} className="manager-dashboard-action-block">
                  <div className="text-semibold-strong">
                    {act.ticketId ? `${act.ticketId}: ` : ''}{act.action}
                  </div>
                  <div className="text-muted-spaced">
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
