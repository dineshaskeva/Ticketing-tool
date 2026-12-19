import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Headphones,
  Shield,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { Avatar, Badge, Button, SkeletonCard, StatCard } from '@/components/ui'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatINR, formatRelativeTime } from '@/utils/formatters'

const STAGES = ['Lead', 'Demo', 'Negotiation', 'Won', 'Lost']

export default function SuperadminDashboardPage() {
  const navigate = useNavigate()
  const companies = useUserStore((s) => s.companies)
  const users = useUserStore((s) => s.users)
  const leads = useFinanceStore((s) => s.leads)
  const platformFinance = useFinanceStore((s) => s.platformFinance)
  const activityLog = useTicketStore((s) => s.activityLog)

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 400)
    return () => clearTimeout(timer)
  }, [])

  const stats = useMemo(() => {
    const totalCompanies = companies.length
    const activeSubscriptions = companies.filter((c) => c.status === 'active').length
    const latestMonth = platformFinance.monthly[platformFinance.monthly.length - 1] || {
      revenue: 0,
      expenses: 0,
    }
    const monthlyRevenue = latestMonth.revenue
    const netProfit = latestMonth.revenue - latestMonth.expenses

    const roleCounts = {
      admins: users.filter((u) => u.role === 'admin').length,
      managers: users.filter((u) => u.role === 'manager').length,
      agents: users.filter((u) => u.role === 'agent').length,
      customers: users.filter((u) => u.role === 'customer').length,
    }

    return { totalCompanies, activeSubscriptions, monthlyRevenue, netProfit, roleCounts }
  }, [companies, users, platformFinance.monthly])

  const leadsFunnel = useMemo(
    () =>
      STAGES.map((stage) => {
        const items = leads.filter((l) => l.stage === stage)
        const value = items.reduce((s, l) => s + l.value, 0)
        return { stage, count: items.length, value }
      }),
    [leads]
  )

  const timeline = useMemo(() => {
    return activityLog.slice(0, 6).map((act) => {
      const actor =
        act.actorId === 'system'
          ? 'AskEva System'
          : users.find((u) => u.id === act.actorId)?.name || 'Platform User'
      const comp = companies.find((c) => c.id === act.companyId)?.name || 'Platform'
      return { ...act, actorName: actor, companyName: comp }
    })
  }, [activityLog, users, companies])

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="h-80 bg-white rounded-xl border border-slate-200 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Main KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Companies"
          value={stats.totalCompanies}
          icon={<Building2 className="w-5 h-5" />}
          tone="ink"
          surface="ink"
          index={0}
        />
        <StatCard
          title="Active Subscriptions"
          value={stats.activeSubscriptions}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="emerald"
          subtitle={`${stats.totalCompanies - stats.activeSubscriptions} suspended`}
          index={1}
        />
        <StatCard
          title="Monthly Revenue"
          value={stats.monthlyRevenue}
          formatter={formatINR}
          icon={<TrendingUp className="w-5 h-5" />}
          tone="sky"
          trend="+11%"
          index={2}
        />
        <StatCard
          title="Monthly Net Profit"
          value={stats.netProfit}
          formatter={formatINR}
          icon={<Wallet className="w-5 h-5" />}
          tone="indigo"
          index={3}
        />
      </div>

      {/* Role Mini-Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Company Admins', count: stats.roleCounts.admins, icon: Shield, tone: 'bg-brand-50 text-brand-600' },
          { label: 'Managers', count: stats.roleCounts.managers, icon: UserCheck, tone: 'bg-purple-50 text-purple-600' },
          { label: 'Support Agents', count: stats.roleCounts.agents, icon: Headphones, tone: 'bg-sky-50 text-sky-600' },
          { label: 'End Customers', count: stats.roleCounts.customers, icon: Users, tone: 'bg-emerald-50 text-emerald-600' },
        ].map((mini) => {
          const Icon = mini.icon
          return (
            <div
              key={mini.label}
              className="bg-white rounded-xl border border-slate-200 shadow-sm px-4 py-3.5 flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{mini.label}</p>
                <p className="text-xl font-semibold text-slate-900 mt-0.5">{mini.count}</p>
              </div>
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${mini.tone}`}>
                <Icon className="w-4 h-4" />
              </div>
            </div>
          )
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Platform Revenue vs Expense
              </h2>
              <p className="text-xs text-slate-500">12-month AskEva SaaS performance (INR)</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/superadmin/finance')}
            >
              Finance
            </Button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={platformFinance.monthly} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="pfRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pfExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F43F5E" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#F43F5E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                />
                <RechartsTooltip
                  formatter={(v, name) => [formatINR(v), name]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#16A34A" strokeWidth={2} fill="url(#pfRev)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#F43F5E" strokeWidth={2} fill="url(#pfExp)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Leads by Stage</h2>
              <p className="text-xs text-slate-500">Sales pipeline volume across stages</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => navigate('/superadmin/leads')}
            >
              Pipeline
            </Button>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadsFunnel} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip
                  formatter={(val, _n, props) => [
                    `${val} leads (${formatINR(props.payload.value)})`,
                    props.payload.stage,
                  ]}
                  contentStyle={{ borderRadius: '10px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#16A34A" radius={[8, 8, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 mt-auto">
            {leadsFunnel.slice(0, 3).map((s) => (
              <div key={s.stage} className="text-xs">
                <span className="text-slate-500 block">{s.stage}</span>
                <span className="font-semibold text-slate-900">{formatINR(s.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Platform Activity Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Cross-Tenant Activity Feed</h2>
        <div className="divide-y divide-slate-100">
          {timeline.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={item.actorName} size="sm" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-slate-900">{item.actorName}</span>
                    <Badge tone="slate">{item.companyName}</Badge>
                    <span className="font-mono text-xs text-brand-600">{item.ticketId}</span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">{item.reason}</p>
                </div>
              </div>
              <span className="text-xs text-slate-400 shrink-0">
                {formatRelativeTime(item.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
