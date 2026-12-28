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
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldCheck, Star, Ticket, Users } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  SkeletonCard,
  StatCard,
} from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { STATUS_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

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

export default function AdminDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)
  const activityLog = useTicketStore((s) => s.activityLog)

  const [loading, setLoading] = useState(true)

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
        .filter((a) => a.companyId === currentUser?.companyId)
        .slice(0, 7),
    [activityLog, currentUser?.companyId]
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

  // 14-day created vs resolved series derived from live company tickets
  const trendData = useMemo(() => {
    const days = []
    for (let i = 13; i >= 0; i--) {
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
  }, [companyTickets])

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
      const open = companyTickets.filter(
        (t) => t.assigneeId === agent.id && !['resolved', 'closed'].includes(t.status)
      ).length
      const total = companyTickets.filter((t) => t.assigneeId === agent.id).length
      return { agent, open, total }
    })
  }, [companyUsers, companyTickets])

  const getActorName = (id) => {
    if (id === 'system') return 'AskEva System'
    return users.find((u) => u.id === id)?.name || 'Team Member'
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
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats.totalUsers}
          icon={<Users className="w-5 h-5" />}
          tone="ink"
          surface="ink"
          subtitle="Staff & customers"
          index={0}
        />
        <StatCard
          title="Open Tickets"
          value={stats.openTickets}
          icon={<Ticket className="w-5 h-5" />}
          tone="sky"
          subtitle="Across all channels"
          index={1}
        />
        <StatCard
          title="Resolved This Week"
          value={stats.resolvedThisWeek}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          trend="+14%"
          index={2}
        />
        <StatCard
          title="SLA At Risk / Breached"
          value={stats.slaBreaches}
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="rose"
          subtitle="Needs attention"
          index={3}
        />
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
          <Button variant="secondary" size="sm" onClick={() => navigate('/admin/tickets')}>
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

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Created vs Resolved (14 Days)
              </h2>
              <p className="text-xs text-slate-500">
                Daily incoming ticket volume compared against resolved cases
              </p>
            </div>
            <Badge tone="indigo">Live Trend</Badge>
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

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">Tickets by Status</h2>
          <p className="text-xs text-slate-500 mb-3">Distribution across workflow stages</p>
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
              <div key={s.status} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-600 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate">{s.name}</span>
                </span>
                <span className="font-semibold text-slate-900">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity & Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/admin/tickets')}
            >
              View Tickets
            </Button>
          </div>
          <div className="divide-y divide-slate-100">
            {companyActivity.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No ticket activity logged yet.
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
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Team Workload</h2>
              <p className="text-xs text-slate-500">Active open tickets per support agent</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/admin/team')}>
              Manage Team
            </Button>
          </div>

          <div className="space-y-4 pt-1">
            {agentWorkload.map(({ agent, open, total }) => {
              const pct = Math.min(100, Math.round((open / 6) * 100))
              return (
                <div key={agent.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={agent.name} size="xs" />
                      <span className="font-medium text-slate-900 truncate">{agent.name}</span>
                    </div>
                    <span className="text-slate-600 font-medium shrink-0">
                      {open} open <span className="text-slate-400">/ {total} total</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        open >= 5 ? 'bg-rose-500' : open >= 3 ? 'bg-amber-500' : 'bg-brand-600'
                      }`}
                      style={{ width: `${Math.max(8, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
