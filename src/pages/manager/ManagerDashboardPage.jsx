import { useEffect, useMemo, useState } from 'react'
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
import { AlertTriangle, ArrowRight, CheckCircle2, Flame, Inbox } from 'lucide-react'
import { TicketDrawer } from '@/components/tickets/TicketDrawer'
import {
  Badge,
  Button,
  EmptyState,
  PriorityBadge,
  Select,
  SkeletonCard,
  SLARing,
  StatCard,
  StatusBadge,
} from '@/components/ui'
import { ticketService } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatRelativeTime } from '@/utils/formatters'
import { getSlaStatus } from '@/utils/sla'

export default function ManagerDashboardPage() {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const assignTicket = useTicketStore((s) => s.assignTicket)
  const users = useUserStore((s) => s.users)

  const [loading, setLoading] = useState(true)
  const [drawerTicketId, setDrawerTicketId] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const companyTickets = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId),
    [tickets, currentUser?.companyId]
  )

  const agentLoads = useMemo(
    () =>
      currentUser
        ? ticketService.getAgentLoads(users, tickets, currentUser.companyId)
        : [],
    [users, tickets, currentUser]
  )

  const stats = useMemo(() => {
    const unassigned = companyTickets.filter((t) => t.status === 'new').length
    const highOpen = companyTickets.filter(
      (t) => t.priority === 'high' && !['resolved', 'closed'].includes(t.status)
    ).length
    const slaAtRisk = companyTickets.filter((t) => {
      if (['resolved', 'closed'].includes(t.status)) return false
      const { riskLevel } = getSlaStatus(t)
      return riskLevel === 'critical' || riskLevel === 'breached'
    }).length
    const startOfToday = new Date()
    startOfToday.setHours(0, 0, 0, 0)
    const resolvedToday = companyTickets.filter(
      (t) =>
        ['resolved', 'closed'].includes(t.status) &&
        new Date(t.updatedAt).getTime() >= startOfToday.getTime()
    ).length

    return { unassigned, highOpen, slaAtRisk, resolvedToday }
  }, [companyTickets])

  const workloadChartData = useMemo(
    () =>
      agentLoads.map(({ agent, openCount }) => ({
        name: agent.name.split(' ')[0],
        fullName: agent.name,
        open: openCount,
      })),
    [agentLoads]
  )

  const needsAttention = useMemo(() => {
    return companyTickets
      .filter((t) => {
        if (['resolved', 'closed'].includes(t.status)) return false
        const { riskLevel } = getSlaStatus(t)
        return (
          (t.status === 'new' && t.priority === 'high') ||
          riskLevel === 'critical' ||
          riskLevel === 'breached'
        )
      })
      .slice(0, 6)
  }, [companyTickets])

  const getCustomerName = (id) =>
    users.find((u) => u.id === id)?.name || 'Customer'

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
          <div className="lg:col-span-5 h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
          <div className="lg:col-span-7 h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Unassigned Queue"
          value={stats.unassigned}
          icon={<Inbox className="w-5 h-5" />}
          tone="ink"
          surface="ink"
          subtitle="Awaiting triage"
          index={0}
        />
        <StatCard
          title="High Priority Open"
          value={stats.highOpen}
          icon={<Flame className="w-5 h-5" />}
          tone="rose"
          subtitle="4h SLA target"
          index={1}
        />
        <StatCard
          title="SLA At Risk"
          value={stats.slaAtRisk}
          icon={<AlertTriangle className="w-5 h-5" />}
          tone="amber"
          subtitle="Below 20% remaining"
          index={2}
        />
        <StatCard
          title="Resolved Today"
          value={stats.resolvedToday}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          subtitle="Closed within SLA"
          index={3}
        />
      </div>

      {/* Workload Chart + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Team Workload</h2>
              <p className="text-xs text-slate-500">Active open tickets per agent</p>
            </div>
            <Badge tone="indigo">{agentLoads.length} Active Agents</Badge>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workloadChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip
                  formatter={(value) => [`${value} open tickets`, 'Workload']}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="open" fill="#16A34A" radius={[8, 8, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Needs Attention</h2>
              <p className="text-xs text-slate-500">
                Unassigned high-priority tickets and SLA alerts
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/manager/queue')}
            >
              Open Tickets
            </Button>
          </div>

          {needsAttention.length === 0 ? (
            <EmptyState
              title="All clear!"
              description="No unassigned high-priority tickets or SLA alerts at the moment."
            />
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {needsAttention.map((t) => (
                <div
                  key={t.id}
                  onClick={() => setDrawerTicketId(t.id)}
                  className="p-4 hover:bg-slate-50/90 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-brand-600">
                        {t.id}
                      </span>
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                      <span className="text-xs text-slate-400">
                        {formatRelativeTime(t.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate">{t.title}</p>
                    <p className="text-xs text-slate-500">Customer: {getCustomerName(t.customerId)}</p>
                  </div>

                  <div
                    className="flex items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <SLARing ticket={t} size="sm" />
                    <Select
                      className="w-44 h-8 text-xs"
                      value={t.assigneeId || ''}
                      placeholder="Quick assign..."
                      onChange={(e) => {
                        if (e.target.value) assignTicket(t.id, e.target.value, currentUser)
                      }}
                      options={agentLoads.map(({ agent, openCount }) => ({
                        value: agent.id,
                        label: `${agent.name} (${openCount})`,
                      }))}
                    />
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
