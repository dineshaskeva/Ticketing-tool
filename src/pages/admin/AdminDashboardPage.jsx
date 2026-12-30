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
import { CreateTicketModal } from '@/components/modals/CreateTicketModal'
import {
  Avatar,
  Badge,
  Button,
  SkeletonCard,
  StatCard,
} from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { STATUS_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { formatRelativeTime } from '@/utils/helpers/formatters'
import { getSlaStatus } from '@/utils/domain/sla'

const STATUS_COLORS = {
  new: '#3B82F6',
  assigned: '#0EA5E9',
  in_progress: '#F59E0B',
  on_hold: '#F97316',
  approval: '#8B5CF6',
  jira_dev: '#A855F7',
  resolved: '#16A34A',
  closed: '#059669',
}

const SYSTEM_ANNOUNCEMENTS = [
  {
    id: 'ann-1',
    type: 'Platform Update',
    tone: 'emerald',
    title: 'ASKEVA Ticketing v2.4 Live — Enhanced SLA & Follow-up Reminders',
    message: 'Automated 7d/3d/1d trial alerts, follow-up reminders, and audit exports are now active.',
    date: 'Today',
  },
  {
    id: 'ann-2',
    type: 'Maintenance',
    tone: 'amber',
    title: 'Scheduled Webhook Maintenance Window',
    message: 'Routine WhatsApp & Email relay maintenance scheduled for Sunday 02:00–02:30 IST with zero ticket loss.',
    date: 'Upcoming',
  },
]

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)
  const activityLog = useTicketStore((s) => s.activityLog)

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
      color: STATUS_COLORS[status] || '#64748B',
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
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
          <div className="lg:col-span-4 h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top Header + Quick Actions (Change 77) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Workspace Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live overview of ticket volume, SLA health, team workload, and recent activity
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<UserPlus className="w-3.5 h-3.5" />}
            onClick={() => navigate('/owner/team')}
          >
            Add Agent
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => setCreateTicketOpen(true)}
          >
            Create Ticket
          </Button>
        </div>
      </div>

      {/* Clickable KPI Cards (Change 71) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div onClick={() => navigate('/owner/team')} className="cursor-pointer transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="w-5 h-5" />}
            tone="ink"
            surface="ink"
            subtitle="Staff & customers"
            index={0}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?status=open')} className="cursor-pointer transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Open Tickets"
            value={stats.openTickets}
            icon={<Ticket className="w-5 h-5" />}
            tone="sky"
            subtitle="Across all channels"
            index={1}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?status=resolved')} className="cursor-pointer transition-transform hover:-translate-y-0.5">
          <StatCard
            title="Resolved This Week"
            value={stats.resolvedThisWeek}
            icon={<CheckCircle2 className="w-5 h-5" />}
            tone="emerald"
            trend="+14%"
            index={2}
          />
        </div>
        <div onClick={() => navigate('/owner/tickets?sla=breached')} className="cursor-pointer transition-transform hover:-translate-y-0.5">
          <StatCard
            title="SLA At Risk / Breached"
            value={stats.slaBreaches}
            icon={<AlertTriangle className="w-5 h-5" />}
            tone="rose"
            subtitle="Needs attention"
            index={3}
          />
        </div>
      </div>

      {/* CSAT & SLA Health Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Customer Happiness (CSAT)
              </div>
              <div className="text-xl font-bold text-ink-900">
                {stats.csatAvg} <span className="text-xs font-normal text-slate-500">/ 5.0 ({stats.ratedCount} rated)</span>
              </div>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => navigate('/owner/tickets')}>
            View Feedback
          </Button>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                SLA Health Compliance
              </div>
              <div className="text-xl font-bold text-ink-900">
                {stats.slaCompliancePct}% <span className="text-xs font-normal text-slate-500">within SLA targets</span>
              </div>
            </div>
          </div>
          <Badge tone={stats.slaCompliancePct >= 85 ? 'emerald' : 'amber'}>
            {stats.slaBreaches} flagged
          </Badge>
        </div>
      </div>

      {/* Charts Row (Changes 72 & 73) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Created vs Resolved ({trendRange} Days)
              </h2>
              <p className="text-xs text-slate-500">
                Created: <strong className="text-slate-800">{trendTotals.created}</strong> · Resolved:{' '}
                <strong className="text-emerald-700">{trendTotals.resolved}</strong>
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTrendRange(d)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer',
                    trendRange === d
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#gradCreated)"
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10B981"
                  strokeWidth={2}
                  fill="url(#gradResolved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Clickable Tickets by Status Chart (Change 73) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">Tickets by Status</h2>
          <p className="text-xs text-slate-500 mb-3">Click any segment to view matching tickets</p>
          <div className="h-52 w-full">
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
                  className="cursor-pointer"
                >
                  {statusBreakdown.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-auto pt-2">
            {statusBreakdown.map((s) => (
              <button
                key={s.status}
                type="button"
                onClick={() => navigate(`/owner/tickets?status=${encodeURIComponent(s.status)}`)}
                className="flex items-center justify-between text-xs hover:bg-slate-50 rounded-md px-1.5 py-0.5 cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-slate-600 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="font-semibold text-slate-900">{s.value}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Activity & Team Workload (Changes 74 & 75) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter recent activity"
                value={activityTypeFilter}
                onChange={(e) => setActivityTypeFilter(e.target.value)}
                className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-700"
              >
                <option value="all">All Activity</option>
                <option value="created">Created</option>
                <option value="assigned">Assigned</option>
                <option value="status_change">Status Change</option>
                <option value="resolved">Resolved</option>
                <option value="sla_risk">SLA Risk</option>
              </select>
              <Button
                variant="ghost"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => navigate('/owner/audit-logs')}
              >
                View All
              </Button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {companyActivity.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No matching ticket activity logged yet.
              </div>
            ) : (
              companyActivity.map((act) => {
                const actorName = getActorName(act.actorId)
                return (
                  <div key={act.id} className="py-3 flex items-start gap-3">
                    <Avatar name={actorName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-800">
                        <span className="font-medium text-slate-900">{actorName}</span>{' '}
                        <span className="text-slate-600">
                          {act.action.replace('_', ' ')} on{' '}
                        </span>
                        <span className="font-mono text-xs font-semibold text-brand-600">
                          {act.ticketId}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{act.reason}</p>
                    </div>
                    <span className="text-xs text-slate-400 shrink-0">
                      {formatRelativeTime(act.createdAt)}
                    </span>
                  </div>
                )
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Team Workload</h2>
              <p className="text-xs text-slate-500">Agent-wise ticket distribution</p>
            </div>
            <div className="flex items-center gap-1">
              {[
                { key: 'open', label: 'Open' },
                { key: 'pending', label: 'Pending' },
                { key: 'resolved', label: 'Resolved' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setWorkloadMode(m.key)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer',
                    workloadMode === m.key
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-1">
            {agentWorkload.map((w) => {
              const count = w[workloadMode]
              const pct = Math.min(100, Math.round((count / Math.max(1, w.total || 6)) * 100))
              return (
                <div key={w.agent.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={w.agent.name} size="xs" />
                      <span className="font-medium text-slate-900 truncate">{w.agent.name}</span>
                    </div>
                    <span className="text-slate-600 font-medium shrink-0">
                      {count} {workloadMode} <span className="text-slate-400">/ {w.total} total</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        workloadMode === 'resolved'
                          ? 'bg-emerald-500'
                          : count >= 5
                          ? 'bg-rose-500'
                          : count >= 3
                          ? 'bg-amber-500'
                          : 'bg-brand-600'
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
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Megaphone className="w-4 h-4 text-brand-600" />
          <span>System Announcements</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SYSTEM_ANNOUNCEMENTS.map((ann) => (
            <div key={ann.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Badge tone={ann.tone}>{ann.type}</Badge>
                <span className="text-[11px] text-slate-400">{ann.date}</span>
              </div>
              <div className="text-xs font-semibold text-slate-900">{ann.title}</div>
              <p className="text-xs text-slate-600">{ann.message}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Floating Support AI Assistant (Change 78) */}
      <div className="fixed bottom-5 right-5 z-40">
        {aiOpen ? (
          <div className="w-80 sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-brand-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Bot className="w-4 h-4" />
                <span>ASKEVA Dashboard Assistant</span>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                aria-label="Close AI Assistant"
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 space-y-2.5 max-h-72 overflow-y-auto bg-slate-50">
              {aiMessages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'p-2.5 rounded-xl text-xs leading-relaxed max-w-[88%]',
                    m.role === 'user'
                      ? 'ml-auto bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  )}
                >
                  {m.text}
                </div>
              ))}
            </div>
            <div className="px-3 pt-2 flex flex-wrap gap-1.5 bg-white border-t border-slate-100">
              {['Ticket counts?', 'SLA status?', 'Team workload?'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    const reply = answerDashboardQuestion(q)
                    setAiMessages((prev) => [
                      ...prev,
                      { id: `u-${Date.now()}`, role: 'user', text: q },
                      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
                    ])
                  }}
                  className="px-2 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[11px] font-medium text-slate-700 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
            <form onSubmit={handleAiSend} className="p-2.5 bg-white flex items-center gap-2">
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask about tickets, SLA, workload..."
                className="flex-1 h-8 px-3 rounded-full border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                aria-label="Send question"
                className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center hover:bg-brand-700 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="h-12 px-4 rounded-full bg-brand-600 hover:bg-brand-700 text-white shadow-lg flex items-center gap-2 text-xs font-semibold cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>AskEva AI</span>
          </button>
        )}
      </div>

      <CreateTicketModal open={createTicketOpen} onClose={() => setCreateTicketOpen(false)} />
    </div>
  )
}
