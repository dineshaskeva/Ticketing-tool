import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Megaphone,
  Plus,
  Send,
  ShieldCheck,
  Star,
  Ticket,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { CreateTicketModal } from '@/components/modals/ticketmanagement/CreateTicketModal'
import {
  Avatar,
  Badge,
  Button,
  Form,
  Input,
  Select,
  SkeletonCard,
  StatCard,
} from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { STATUS_LABELS } from '@/services/ticketService'
import { useSelector } from 'react-redux'
import { cn } from '@/utils/helpers/cn'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'
import { getSystemAnnouncements } from '@/utils/entities/dashboardUtils'

const STATUS_COLORS = {
  new: 'var(--info)',
  assigned: 'var(--sky-500)',
  in_progress: 'var(--warning)',
  on_hold: 'var(--orange-500)',
  approval: 'var(--violet-500)',
  jira_dev: 'var(--purple-500)',
  resolved: 'var(--green-600)',
  closed: 'var(--success-600)',
}

const SYSTEM_ANNOUNCEMENTS = getSystemAnnouncements()

export default function WorkspaceDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)
  const activityLog = useSelector((s) => s.tickets.activityLog)

  const [loading, setLoading] = useState(true)
  const [trendRange, setTrendRange] = useState(14)
  const [activityTypeFilter, setActivityTypeFilter] = useState('all')
  const [workloadMode, setWorkloadMode] = useState('open')
  const [createTicketOpen, setCreateTicketOpen] = useState(false)

  // Floating AI Assistant (Change 78)
  const [aiOpen, setAiOpen] = useState(false)
  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState([
    {
      id: 'ai-welcome',
      role: 'assistant',
      text: 'Hi! Ask me about ticket counts, SLA status, or team workload.',
    },
  ])

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyUsers = useMemo(
    () => users.filter((u) => u.companyId === currentUser?.companyId),
    [users, currentUser?.companyId]
  )

  const companyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const companyActivity = useMemo(
    () =>
      activityLog
        .filter((a) => {
          if (a.companyId !== currentUser?.companyId) return false
          if (activityTypeFilter !== 'all' && a.action !== activityTypeFilter) return false
          return true
        })
        .slice(0, 7),
    [activityLog, currentUser?.companyId, activityTypeFilter]
  )

  const stats = useMemo(() => {
    const totalUsers = companyUsers.length
    const openTickets = companyTickets.filter(
      (t) => !['resolved', 'closed'].includes(t.status)
    ).length
    const weekAgo = Date.now() - 7 * 24 * 3600 * 1000
    const resolvedThisWeek = companyTickets.filter(
      (t) =>
        ['resolved', 'closed'].includes(t.status) &&
        new Date(t.updatedAt).getTime() >= weekAgo
    ).length
    const slaBreaches = companyTickets.filter((t) => {
      if (['resolved', 'closed', 'on_hold'].includes(t.status)) return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'breached' || riskLevel === 'critical'
    }).length

    const activeSlaCount = companyTickets.filter((t) => !['closed'].includes(t.status)).length
    const slaCompliancePct =
      activeSlaCount > 0
        ? Math.max(0, Math.round(((activeSlaCount - slaBreaches) / activeSlaCount) * 100))
        : 100

    const rated = companyTickets.filter((t) => typeof t.rating === 'number' && t.rating > 0)
    const csatAvg = rated.length
      ? (rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1)
      : '—'

    return {
      totalUsers,
      openTickets,
      resolvedThisWeek,
      slaBreaches,
      slaCompliancePct,
      csatAvg,
      ratedCount: rated.length,
    }
  }, [companyUsers, companyTickets])

  // Interactive Created vs Resolved series (Change 72)
  const trendData = useMemo(() => {
    const days = []
    for (let i = trendRange - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 3600 * 1000)
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
      const dayEnd = dayStart + 24 * 3600 * 1000
      const createdToday = companyTickets.filter((t) => {
        const ms = new Date(t.createdAt).getTime()
        return ms >= dayStart && ms < dayEnd
      }).length
      const resolvedToday = companyTickets.filter((t) => {
        const ms = new Date(t.updatedAt).getTime()
        return ['resolved', 'closed'].includes(t.status) && ms >= dayStart && ms < dayEnd
      }).length

      days.push({
        day: label,
        created: createdToday,
        resolved: resolvedToday,
      })
    }
    return days
  }, [companyTickets, trendRange])

  const trendTotals = useMemo(
    () =>
      trendData.reduce(
        (acc, d) => ({ created: acc.created + d.created, resolved: acc.resolved + d.resolved }),
        { created: 0, resolved: 0 }
      ),
    [trendData]
  )

  const statusBreakdown = useMemo(() => {
    const counts = {}
    companyTickets.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1
    })
    return Object.entries(counts).map(([status, value]) => ({
      name: STATUS_LABELS[status] || status,
      status,
      value,
      color: STATUS_COLORS[status] || 'var(--text-muted)',
    }))
  }, [companyTickets])

  const agentWorkload = useMemo(() => {
    const agents = companyUsers.filter(
      (u) => isAgentRole(normalizeRole(u.role, u.tier)) && u.status === 'active'
    )
    return agents.map((agent) => {
      const assigned = companyTickets.filter((t) => t.assigneeId === agent.id)
      const open = assigned.filter((t) => !['resolved', 'closed'].includes(t.status)).length
      const pending = assigned.filter((t) =>
        ['new', 'open', 'pending_customer', 'on_hold'].includes(t.status)
      ).length
      const resolved = assigned.filter((t) => ['resolved', 'closed'].includes(t.status)).length
      return { agent, open, pending, resolved, total: assigned.length }
    })
  }, [companyUsers, companyTickets])

  const getActorName = (id) => {
    if (id === 'system') return 'AskEva System'
    return users.find((u) => u.id === id)?.name || 'Team Member'
  }

  // AI Assistant grounded in live dashboard data (Change 78)
  const answerDashboardQuestion = (question) => {
    const q = question.toLowerCase()
    if (q.includes('sla') || q.includes('breach') || q.includes('risk')) {
      return `SLA Compliance is ${stats.slaCompliancePct}%. Currently ${stats.slaBreaches} active ticket(s) are breached or at critical SLA risk.`
    }
    if (q.includes('workload') || q.includes('agent') || q.includes('team') || q.includes('busy')) {
      if (agentWorkload.length === 0) return 'No active support agents found in this workspace.'
      const sorted = [...agentWorkload].sort((a, b) => b.open - a.open)
      const busiest = sorted[0]
      const summary = sorted.map((w) => `${w.agent.name}: ${w.open} open (${w.resolved} resolved)`).join('; ')
      return `Busiest agent is ${busiest.agent.name} with ${busiest.open} open ticket(s). Team breakdown — ${summary}.`
    }
    if (q.includes('ticket') || q.includes('count') || q.includes('open') || q.includes('resolved')) {
      return `Total tickets: ${companyTickets.length}. Open: ${stats.openTickets}, Resolved this week: ${stats.resolvedThisWeek}, CSAT: ${stats.csatAvg}/5.0.`
    }
    return `Live Summary: ${companyTickets.length} total tickets (${stats.openTickets} open, ${stats.resolvedThisWeek} resolved this week), ${stats.slaCompliancePct}% SLA compliance (${stats.slaBreaches} at risk), and ${agentWorkload.length} active agent(s).`
  }

  const handleAiSend = (e) => {
    e.preventDefault()
    const text = aiInput.trim()
    if (!text) return
    const reply = answerDashboardQuestion(text)
    setAiMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
    ])
    setAiInput('')
  }

  if (loading) {
    return (
      <div className="stack-xl">
        <div className="grid-1 gap-4 stat-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid-1 gap-6 dashboard-grid">
          <div className="rounded-3-border bg-surface admin-dashboard-box" />
          <div className="rounded-3-border bg-surface admin-dashboard-box-2" />
        </div>
      </div>
    )
  }

  return (
    <div className="stack-xl">
      {/* Top Header + Quick Actions (Change 77) */}
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">Workspace Dashboard</h1>
          <p className="text-small text-muted mt-0-5">
            Live overview of ticket volume, SLA health, team workload, and recent activity
          </p>
        </div>
        <div className="row wrap-gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<UserPlus className="icon-sm" />}
            onClick={() => navigate('/owner/team')}
          >
            Add Agent
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus className="icon-sm" />}
            onClick={() => setCreateTicketOpen(true)}
          >
            Create Ticket
          </Button>
        </div>
      </div>

      {/* Clickable KPI Cards (Change 71) */}
      <div className="grid-1 gap-4 stat-grid">
        <div onClick={() => navigate('/owner/team')} className="clickable transition-timing-function-cubic-bezier0-4x0x0-2x1 admin-dashboard-navigate-block">
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="icon-lg" />}
            tone="ink"
            surface="ink"
            subtitle="Staff & customers"
            index={0}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?status=open')} className="clickable transition-timing-function-cubic-bezier0-4x0x0-2x1 admin-dashboard-navigate-block">
          <StatCard
            title="Open Tickets"
            value={stats.openTickets}
            icon={<Ticket className="icon-lg" />}
            tone="sky"
            subtitle="Across all channels"
            index={1}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?status=resolved')} className="clickable transition-timing-function-cubic-bezier0-4x0x0-2x1 admin-dashboard-navigate-block">
          <StatCard
            title="Resolved This Week"
            value={stats.resolvedThisWeek}
            icon={<CheckCircle2 className="icon-lg" />}
            tone="emerald"
            trend="+14%"
            index={2}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?sla=breached')} className="clickable transition-timing-function-cubic-bezier0-4x0x0-2x1 admin-dashboard-navigate-block">
          <StatCard
            title="SLA At Risk / Breached"
            value={stats.slaBreaches}
            icon={<AlertTriangle className="icon-lg" />}
            tone="rose"
            subtitle="Needs attention"
            index={3}
          />
        </div>
      </div>

      {/* CSAT & SLA Health Strip */}
      <div className="grid-1 gap-4 two-column-grid">
        <div className="row p-5-bg-surface-shadow rounded-3-border between gap-4">
          <div className="row gap-3-5">
            <div className="row no-shrink-rounded-3 bg-warning-50 text-warning justify-center admin-dashboard-icon-box">
              <Star className="icon-lg admin-dashboard-star-icon" />
            </div>
            <div>
              <div className="text-small text-muted text-semibold caps">
                Customer Happiness (CSAT)
              </div>
              <div className="bold text-ink admin-dashboard-csat-avg-text">
                {stats.csatAvg} <span className="text-small text-muted normal">/ 5.0 ({stats.ratedCount} rated)</span>
              </div>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/owner/tickets')}>
            View Feedback
          </Button>
        </div>

        <div className="row p-5-bg-surface-shadow rounded-3-border between gap-4">
          <div className="row gap-3-5">
            <div className="row text-success-600 no-shrink-rounded-3 bg-success-50 justify-center admin-dashboard-icon-box-2">
              <ShieldCheck className="icon-lg" />
            </div>
            <div>
              <div className="text-small text-muted text-semibold caps">
                SLA Health Compliance
              </div>
              <div className="bold text-ink admin-dashboard-csat-avg-text">
                {stats.slaCompliancePct}% <span className="text-small text-muted normal">within SLA targets</span>
              </div>
            </div>
          </div>
          <Badge tone={stats.slaCompliancePct >= 85 ? 'emerald' : 'amber'}>
            {stats.slaBreaches} flagged
          </Badge>
        </div>
      </div>

      {/* Charts Row (Changes 72 & 73) */}
      <div className="grid-1 gap-6 dashboard-grid">
        <div className="card-p-6 admin-dashboard-created-vs-resolved-card">
          <div className="row between gap-3 wrap mb-4">
            <div>
              <h2 className="text-large text-semibold text-strong-2">
                Created vs Resolved ({trendRange} Days)
              </h2>
              <p className="text-small text-muted">
                Created: <strong className="text-title">{trendTotals.created}</strong> · Resolved:{' '}
                <strong className="text-success-dark">{trendTotals.resolved}</strong>
              </p>
            </div>
            <div className="row gap-1-5">
              {[7, 14, 30].map((d) => (
                <Button
                  key={d}
                  variant="plain"
                  onClick={() => setTrendRange(d)}
                  className={cn(
                    'text-small text-semibold clickable rounded-2 p-1x2-5',
                    trendRange === d
                      ? 'fill-primary'
                      : 'text-secondary bg-surface-subtle admin-dashboard-trend-range-button-not-trend-range'
                  )}
                >
                  {d}d
                </Button>
              ))}
            </div>
          </div>
          <div className="full-width admin-dashboard-block">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--green-600)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--green-600)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--success)" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="var(--success)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="var(--green-600)"
                  strokeWidth={2}
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="var(--success)"
                  strokeWidth={2}
                  fill="url(#gradResolved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clickable Tickets by Status Chart (Change 73) */}
        <div className="card-p-6 stack-column admin-dashboard-tickets-status-card">
          <h2 className="text-large text-semibold text-strong-2">Tickets by Status</h2>
          <p className="text-small text-muted mb-3">Click any segment to view matching tickets</p>
          <div className="full-width admin-dashboard-block-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={78}
                  paddingAngle={3}
                  onClick={(entry) => {
                    if (entry?.status) navigate(`/owner/tickets?status=${encodeURIComponent(entry.status)}`)
                  }}
                  className="clickable"
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid var(--border)',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="half-grid-tight pt-2 admin-dashboard-grid">
            {statusBreakdown.map((s) => (
              <Button
                key={s.status}
                variant="plain"
                onClick={() => navigate(`/owner/tickets?status=${encodeURIComponent(s.status)}`)}
                className="row text-small between clickable p-0-5x1-5 admin-dashboard-navigate-button"
              >
                <span className="row ellipsis gap-1-5 text-secondary">
                  <span
                    className="rounded-full size-2-5 keep-size"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="ellipsis">{s.name}</span>
                </span>
                <span className="text-semibold text-strong-2">{s.value}</span>
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Activity & Team Workload (Changes 74 & 75) */}
      <div className="grid-1 gap-6 dashboard-grid">
        <div className="stack-md card-p-6 admin-dashboard-recent-activity-card">
          <div className="row between wrap-gap-2">
            <h2 className="text-large text-semibold text-strong-2">Recent Activity</h2>
            <div className="row gap-2">
              <Select
                bare
                size="small"
                aria-label="Filter recent activity"
                value={activityTypeFilter}
                onChange={(e) => setActivityTypeFilter(e.target.value)}
              >
                <option value="all">All Activity</option>
                <option value="created">Created</option>
                <option value="assigned">Assigned</option>
                <option value="status_change">Status Change</option>
                <option value="resolved">Resolved</option>
                <option value="sla_risk">SLA Risk</option>
              </Select>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="icon-sm" />}
                onClick={() => navigate('/owner/audit')}
              >
                View All
              </Button>
            </div>
          </div>
          <div className="divided-list">
            {companyActivity.length === 0 ? (
              <div className="text-center-muted text-small pt-8-pb-8">
                No matching ticket activity logged yet.
              </div>
            ) : (
              companyActivity.map((act) => {
                const actorName = getActorName(act.actorId)
                return (
                  <div key={act.id} className="row-top gap-3 pt-3-pb-3">
                    <Avatar name={actorName} size="sm" />
                    <div className="fill-shrink">
                      <p className="text-body text-title">
                        <span className="text-medium-weight-strong">{actorName}</span>{' '}
                        <span className="text-secondary">
                          {act.action.replace('_', ' ')} on{' '}
                        </span>
                        <span className="text-small text-primary text-semibold code-text">
                          {act.ticketId}
                        </span>
                      </p>
                      <p className="clip-muted text-small mt-0-5">{act.reason}</p>
                    </div>
                    <span className="text-small text-faint keep-size">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="stack-md card-p-6 admin-dashboard-team-workload-card">
          <div className="row between wrap-gap-2">
            <div>
              <h2 className="text-large text-semibold text-strong-2">Team Workload</h2>
              <p className="text-small text-muted">Agent-wise ticket distribution</p>
            </div>
            <div className="row gap-1">
              {[
                { key: 'open', label: 'Open' },
                { key: 'pending', label: 'Pending' },
                { key: 'resolved', label: 'Resolved' },
              ].map((m) => (
                <Button
                  key={m.key}
                  variant="plain"
                  onClick={() => setWorkloadMode(m.key)}
                  className={cn(
                    'text-11px text-semibold clickable rounded-2 p-1x2-5',
                    workloadMode === m.key
                      ? 'fill-primary'
                      : 'text-secondary bg-surface-subtle admin-dashboard-trend-range-button-not-trend-range'
                  )}
                >
                  {m.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="stack-md pad-top">
            {agentWorkload.map((w) => {
              const count = w[workloadMode]
              const pct = Math.min(100, Math.round((count / Math.max(1, w.total || 6)) * 100))
              return (
                <div key={w.agent.id} className="field-stack">
                  <div className="row text-small between">
                    <div className="row gap-2 can-shrink">
                      <Avatar name={w.agent.name} size="xs" />
                      <span className="clip-medium-strong">{w.agent.name}</span>
                    </div>
                    <span className="medium text-secondary keep-size">
                      {count} {workloadMode} <span className="text-faint">/ {w.total} total</span>
                    </span>
                  </div>
                  <div className="rounded-full overflow-hidden bg-surface-subtle h-2">
                    <div
                      className={`admin-dashboard-block-3 ${
                        workloadMode === 'resolved'
                          ? 'bar-success'
                          : count >= 5
                          ? 'bar-danger'
                          : count >= 3
                          ? 'bar-warning'
                          : 'bar-primary'
                      }`}
                      style={{ width: `${Math.max(count > 0 ? 8 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Bottom System Announcements Section (Change 76) */}
      <div className="stack-sm p-5-bg-surface-shadow rounded-3-border">
        <div className="row text-body gap-2-bold-strong">
          <Megaphone className="icon-md text-primary" />
          <span>System Announcements</span>
        </div>
        <div className="grid-1 gap-3 admin-dashboard-grid-2">
          {SYSTEM_ANNOUNCEMENTS.map((ann) => (
            <div key={ann.id} className="field-stack rounded-3-border p-3-5 bg-surface-muted">
              <div className="row between gap-2">
                <Badge tone={ann.tone}>{ann.type}</Badge>
                <span className="text-tiny-faint">{ann.date}</span>
              </div>
              <div className="text-small text-semibold text-strong-2">{ann.title}</div>
              <p className="text-small text-secondary">{ann.message}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Support AI Assistant (Change 78) */}
      <div className="admin-dashboard-block-4">
        {aiOpen ? (
          <div className="rounded-4-border overflow-hidden stack-column bg-surface admin-dashboard-askeva-dashboard-assistant-box">
            <div className="row between fill-primary data-cell-compact">
              <div className="row text-small bold gap-2">
                <Bot className="icon-md" />
                <span>ASKEVA Dashboard Assistant</span>
              </div>
              <Button
                variant="plain"
                onClick={() => setAiOpen(false)}
                aria-label="Close AI Assistant"
                className="p-1 clickable rounded-2 hover-bg-white-15"
              >
                <X className="icon-md" />
              </Button>
            </div>
            <div className="overflow-y-auto stack-sm-tight p-3-bg-surface-muted max-h-72">
              {aiMessages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'text-small-leading-1-625 p-2-5 rounded-3 admin-dashboard-text',
                    m.role === 'user'
                      ? 'fill-primary push-right'
                      : 'border-border bg-surface-body outlined'
                  )}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="gap-1-5 pt-2-border-top-light wrap bg-surface flex admin-dashboard-row">
              {['Ticket counts?', 'SLA status?', 'Team workload?'].map((q) => (
                <Button
                  key={q}
                  variant="plain"
                  onClick={() => {
                    const reply = answerDashboardQuestion(q)
                    setAiMessages((prev) => [
                      ...prev,
                      { id: `u-${Date.now()}`, role: 'user', text: q },
                      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
                    ])
                  }}
                  className="text-11px rounded-full medium clickable text-body-2 admin-dashboard-button"
                >
                  {q}
                </Button>
              ))}
            </div>
            <Form onSubmit={handleAiSend} className="row p-2-5 gap-2 bg-surface">
              <Input
                bare
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask about tickets, SLA, workload..."
                className="text-small rounded-full fill-space focus-no-outline focus-shadow-ring admin-dashboard-ask-about-tickets-input"
              />
              <Button
                variant="plain"
                type="submit"
                aria-label="Send question"
                className="row rounded-full size-8 clickable hover-bg-primary-dark admin-dashboard-send-question-button"
              >
                <Send className="icon-sm" />
              </Button>
            </Form>
          </div>
        ) : (
          <Button
            variant="plain"
            onClick={() => setAiOpen(true)}
            className="row text-small rounded-full text-semibold clickable admin-dashboard-ai-open-button"
          >
            <Bot className="icon-md" />
            <span>AskEva AI</span>
          </Button>
        )}
      </div>

      <CreateTicketModal open={createTicketOpen} onClose={() => setCreateTicketOpen(false)} />
    </div>
  )
}
