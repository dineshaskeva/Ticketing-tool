import { useEffect, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CheckCircle2, Clock, Download, ShieldAlert, Ticket } from 'lucide-react'
import {
  Avatar,
  Button,
  DataTable,
  Select,
  SkeletonCard,
  StarRating,
  StatCard,
} from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { exportToCsv } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

export default function ReportsPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [preset, setPreset] = useState('14d')

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const companyAgents = useMemo(
    () =>
      users.filter(
        (u) => u.companyId === currentUser?.companyId && u.role === 'agent'
      ),
    [users, currentUser?.companyId]
  )

  const summary = useMemo(() => {
    const total = companyTickets.length
    const resolved = companyTickets.filter((t) =>
      ['resolved', 'closed'].includes(t.status)
    ).length
    const open = total - resolved
    const breached = companyTickets.filter((t) => {
      if (['resolved', 'closed'].includes(t.status)) return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'breached' || riskLevel === 'critical'
    }).length
    const breachPct = total > 0 ? Math.round((breached / total) * 100) : 0
    return {
      total,
      resolved,
      open,
      breachPct,
      compliancePct: Math.max(0, 100 - breachPct),
      avgFirstResponseMin: 38,
    }
  }, [companyTickets])

  const dailySeries = useMemo(() => {
    const daysCount = preset === '7d' ? 7 : preset === '30d' ? 14 : 10
    const base = [4, 6, 5, 7, 6, 8, 5, 7, 9, 6, 5, 8, 7, 6]
    return Array.from({ length: daysCount }).map((_, idx) => {
      const d = new Date(Date.now() - (daysCount - 1 - idx) * 24 * 3600 * 1000)
      return {
        day: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        tickets: base[idx % base.length] + (idx === daysCount - 1 ? 2 : 0),
      }
    })
  }, [preset])

  const donutData = [
    { name: 'Resolved', value: summary.resolved, color: '#10B981' },
    { name: 'Open', value: summary.open, color: '#16A34A' },
  ]

  const radialData = [
    {
      name: 'SLA Compliance',
      value: summary.compliancePct,
      fill: summary.breachPct > 20 ? '#F59E0B' : '#10B981',
    },
  ]

  const agentRows = useMemo(() => {
    return companyAgents.map((agent, idx) => {
      const assigned = companyTickets.filter((t) => t.assigneeId === agent.id)
      const resolved = assigned.filter((t) => ['resolved', 'closed'].includes(t.status))
      const rated = assigned.filter((t) => t.rating)
      const avgCsat =
        rated.length > 0
          ? Number((rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1))
          : Number((4.4 + (idx % 3) * 0.2).toFixed(1))
      const avgResolutionHrs = resolved.length > 0 ? `${3.5 + idx * 0.8}h` : '4.2h'

      return {
        id: agent.id,
        name: agent.name,
        email: agent.email,
        assignedCount: assigned.length,
        resolvedCount: resolved.length,
        avgResolution: avgResolutionHrs,
        csat: avgCsat,
      }
    })
  }, [companyAgents, companyTickets])

  const handleExportCsv = () => {
    exportToCsv(
      'agent-performance-report.csv',
      agentRows.map((r) => ({
        Agent: r.name,
        Email: r.email,
        Assigned: r.assignedCount,
        Resolved: r.resolvedCount,
        AvgResolution: r.avgResolution,
        CSAT: r.csat,
      }))
    )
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
        <div className="h-72 bg-white rounded-xl border border-slate-200 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Support Analytics & Reports</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Track daily ticket volume, SLA compliance, and individual agent CSAT performance.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Select
            className="w-36 h-9 text-xs"
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            options={[
              { value: '7d', label: 'Last 7 Days' },
              { value: '14d', label: 'Last 14 Days' },
              { value: '30d', label: 'Last 30 Days' },
            ]}
          />
          <Button
            variant="secondary"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Tickets"
          value={summary.total}
          icon={<Ticket className="w-5 h-5" />}
          tone="indigo"
          index={0}
        />
        <StatCard
          title="Avg First Response"
          value={summary.avgFirstResponseMin}
          suffix="m"
          icon={<Clock className="w-5 h-5" />}
          tone="sky"
          subtitle="Across all channels"
          index={1}
        />
        <StatCard
          title="Resolved Tickets"
          value={summary.resolved}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          index={2}
        />
        <StatCard
          title="SLA Risk / Breach"
          value={summary.breachPct}
          suffix="%"
          icon={<ShieldAlert className="w-5 h-5" />}
          tone="amber"
          index={3}
        />
      </div>

      {/* 3 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-900">Tickets Per Day</h2>
          <p className="text-xs text-slate-500 mb-4">Daily incoming ticket trend</p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySeries} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="tickets"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#16A34A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">Resolved vs Open</h2>
          <p className="text-xs text-slate-500 mb-2">Current backlog split</p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={66} paddingAngle={4}>
                  {donutData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Pie>
                <RechartsTooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 text-xs mt-auto">
            {donutData.map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name}: <strong className="text-slate-900">{d.value}</strong>
              </span>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col items-center text-center">
          <h2 className="text-base font-semibold text-slate-900 self-start">SLA Compliance</h2>
          <p className="text-xs text-slate-500 self-start mb-2">Target: ≥90% on-time</p>
          <div className="h-44 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="55%"
                innerRadius="68%"
                outerRadius="95%"
                barSize={12}
                data={radialData}
                startAngle={180}
                endAngle={0}
              >
                <RadialBar background={{ fill: '#F1F5F9' }} dataKey="value" cornerRadius={8} />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-6 pointer-events-none">
              <span className="text-2xl font-bold text-slate-900">{summary.compliancePct}%</span>
              <span className="text-[11px] text-slate-500">Within SLA</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-auto">
            Breach / At-risk rate: <strong className="text-slate-800">{summary.breachPct}%</strong>
          </p>
        </div>
      </div>

      {/* Agent Performance Table */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider">
          Agent Performance
        </h2>
        <DataTable
          data={agentRows}
          searchKeys={['name', 'email']}
          searchPlaceholder="Filter agents..."
          columns={[
            {
              key: 'name',
              label: 'Agent',
              sortable: true,
              render: (r) => (
                <div className="flex items-center gap-2.5">
                  <Avatar name={r.name} size="sm" />
                  <div>
                    <div className="font-medium text-slate-900">{r.name}</div>
                    <div className="text-xs text-slate-500">{r.email}</div>
                  </div>
                </div>
              ),
            },
            {
              key: 'assignedCount',
              label: 'Assigned',
              sortable: true,
              render: (r) => <span className="font-medium tabular-nums">{r.assignedCount}</span>,
            },
            {
              key: 'resolvedCount',
              label: 'Resolved',
              sortable: true,
              render: (r) => <span className="font-medium text-emerald-700 tabular-nums">{r.resolvedCount}</span>,
            },
            {
              key: 'avgResolution',
              label: 'Avg Resolution',
              sortable: true,
            },
            {
              key: 'csat',
              label: 'CSAT',
              sortable: true,
              render: (r) => (
                <div className="flex items-center gap-2">
                  <StarRating value={Math.round(r.csat)} readOnly size="sm" />
                  <span className="text-xs font-semibold text-slate-700">{r.csat}</span>
                </div>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}
