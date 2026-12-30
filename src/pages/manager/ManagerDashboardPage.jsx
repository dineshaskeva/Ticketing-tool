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
      { label: 'Total Tickets', value: companyTickets.length, tone: 'text-slate-900' },
      { label: 'New Tickets', value: countBy('new'), tone: 'text-blue-700' },
      { label: 'To Do', value: countBy('assigned'), tone: 'text-sky-700' },
      { label: 'In Progress', value: countBy('in_progress'), tone: 'text-amber-700' },
      { label: 'On Hold', value: countBy('on_hold'), tone: 'text-orange-700' },
      { label: 'Approval Pending', value: countBy('approval'), tone: 'text-purple-700' },
      { label: 'With Developer', value: countBy('jira_dev'), tone: 'text-indigo-700' },
      { label: 'Review', value: countBy('resolved'), tone: 'text-emerald-700' },
      { label: 'Completed', value: countBy('closed'), tone: 'text-emerald-800' },
      { label: 'Overdue Tickets', value: overdue, tone: 'text-rose-700' },
      { label: 'SLA Breached', value: overdue, tone: 'text-rose-700' },
      { label: 'SLA At Risk', value: slaAtRisk, tone: 'text-amber-700' },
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
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Manager Operations Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Tenant-scoped ticket lifecycle, SLA health, L1/L2 workload, and escalation approvals
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            aria-label="Dashboard date range"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>
          <Button size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />} onClick={() => navigate('/manager/tickets')}>
            Ticket Queue
          </Button>
        </div>
      </div>

      {/* 12 Live KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-3.5">
            <div className="text-[11px] font-semibold text-slate-500">{k.label}</div>
            <div className={`text-2xl font-bold mt-1 tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Workload Chart & Priority Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">L1 &amp; L2 Agent Workload</h2>
              <p className="text-xs text-slate-500">
                L1 Agents: {l1Loads.length} · L2 Agents: {l2Loads.length} (live open ticket counts)
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/manager/team')}>
              Team Management
            </Button>
          </div>
          <div className="h-[240px]">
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

        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Priority Distribution</h2>
          <div className="space-y-2.5">
            {priorityDist.map((p) => (
              <div key={p.priority} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-200/70 text-xs">
                <PriorityBadge priority={p.priority} />
                <span className="font-bold text-slate-900 tabular-nums">{p.count} ticket(s)</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-brand-600" /> Pending Escalations
              </span>
              <Badge tone={pendingApprovals.length > 0 ? 'amber' : 'emerald'}>
                {pendingApprovals.length}
              </Badge>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => navigate('/manager/escalations')}
            >
              Review Approvals Queue
            </Button>
          </div>
        </div>
      </div>

      {/* SLA Attention & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Tickets Approaching SLA / Unassigned
              </h2>
              <p className="text-xs text-slate-500">Assign directly to an eligible L1 or L2 agent</p>
            </div>
          </div>
          {needsAttention.length === 0 ? (
            <div className="p-6">
              <EmptyState icon={<CheckCircle2 className="w-7 h-7" />} title="All SLAs healthy" description="No unassigned or SLA at-risk tickets." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {needsAttention.map((tk) => (
                <div key={tk.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70">
                  <div className="min-w-0 cursor-pointer" onClick={() => setDrawerTicketId(tk.id)}>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-brand-700">{tk.id}</span>
                      <PriorityBadge priority={tk.priority} />
                      <StatusBadge status={tk.status} />
                    </div>
                    <div className="text-sm font-medium text-slate-900 truncate mt-0.5">{tk.title}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                      className="w-40"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Ticket Activities</h2>
            <button
              type="button"
              onClick={() => navigate('/manager/audit')}
              className="text-xs font-semibold text-brand-700 cursor-pointer"
            >
              Audit Log
            </button>
          </div>
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No recent ticket activities recorded.</div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {recentActivity.map((act) => (
                <div key={act.id} className="px-5 py-3">
                  <div className="font-semibold text-slate-900">
                    {act.ticketId ? `${act.ticketId}: ` : ''}{act.action}
                  </div>
                  <div className="text-slate-500 mt-0.5">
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
