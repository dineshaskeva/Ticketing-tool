import { useMemo, useState } from 'react'
import { Activity, Building2, CreditCard, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getTrialStatus } from '@/services/tenantService'
import { DEFAULT_TICKETING_MODULES, usePlatformStore } from '@/store/platformStore'
import { formatINR } from '@/utils/helpers/formatters'

const STATUS_COLORS = {
  Active: '#28a735',
  Trial: '#0284c7',
  Expired: '#d97706',
  Suspended: '#dc2626',
}

export default function PlatformAnalyticsPage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices)
  const moduleUsage = usePlatformStore((s) => s.moduleUsage)

  const [dateRange, setDateRange] = useState('all')

  const filteredTenants = useMemo(() => {
    if (dateRange === 'all') return tenants
    const days = dateRange === '7d' ? 7 : 30
    const cutoff = Date.now() - days * 86400000
    return tenants.filter((t) => new Date(t.createdAt || t.joinedAt).getTime() >= cutoff)
  }, [tenants, dateRange])

  const stats = useMemo(() => {
    const active = filteredTenants.filter((t) => t.status === 'active').length
    const trialList = filteredTenants.filter((t) => t.status === 'trial')
    const expiredTrials = trialList.filter((t) => getTrialStatus(t).isExpired).length
    const activeTrials = trialList.length - expiredTrials
    const suspended = filteredTenants.filter((t) => t.status === 'suspended').length

    const total = filteredTenants.length
    const conversionRate = total > 0 ? Math.round((active / total) * 100) : 0

    const paidRevenue = invoices
      .filter((i) => i.status === 'Paid')
      .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)

    const mrr = filteredTenants
      .filter((t) => t.status === 'active')
      .reduce((sum, t) => {
        const p = plans.find((x) => x.id === t.planId)
        return sum + (p?.monthlyPrice || 0)
      }, 0)

    const statusBreakdown = [
      { name: 'Active', value: active },
      { name: 'Trial', value: activeTrials },
      { name: 'Expired', value: expiredTrials },
      { name: 'Suspended', value: suspended },
    ]

    const planDistribution = plans.map((p) => ({
      name: p.name,
      businesses: filteredTenants.filter((t) => t.planId === p.id).length,
      mrr:
        filteredTenants.filter((t) => t.planId === p.id && t.status === 'active').length *
        p.monthlyPrice,
    }))

    // Module adoption (enabled by plan) + actual recorded feature access from localStorage
    const moduleStats = DEFAULT_TICKETING_MODULES.map((mod) => {
      const enabledCount = filteredTenants.filter((t) => {
        const p = plans.find((x) => x.id === t.planId)
        return (p?.enabledModules || []).includes(mod)
      }).length

      const accessCount = filteredTenants.reduce((sum, t) => {
        return sum + (moduleUsage?.[t.id]?.[mod]?.count || 0)
      }, 0)

      return { mod, enabledCount, accessCount }
    })

    const totalTrackedEvents = moduleStats.reduce((sum, m) => sum + m.accessCount, 0)

    return {
      total,
      active,
      activeTrials,
      expiredTrials,
      suspended,
      conversionRate,
      paidRevenue: paidRevenue || mrr,
      mrr,
      statusBreakdown,
      planDistribution,
      moduleStats,
      totalTrackedEvents,
    }
  }, [filteredTenants, plans, invoices, moduleUsage])

  const kpis = [
    {
      label: 'Business Registrations',
      value: stats.total,
      sub: `${stats.active} active · ${stats.activeTrials} in trial`,
      icon: Building2,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Trial Conversion Rate',
      value: `${stats.conversionRate}%`,
      sub: `${stats.active} converted of ${stats.total} businesses`,
      icon: TrendingUp,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Platform Revenue (MRR)',
      value: formatINR(stats.mrr),
      sub: `Total billed: ${formatINR(stats.paidRevenue)}`,
      icon: CreditCard,
      iconBg: 'bg-sky-50 text-sky-600 border-sky-100',
    },
    {
      label: 'Recorded Feature Usage',
      value: stats.totalTrackedEvents,
      sub: stats.totalTrackedEvents > 0 ? 'Tracked module sessions' : 'No module sessions recorded yet',
      icon: Activity,
      iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Platform Analytics</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Analytics</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Business growth, trial conversion, plan distribution, revenue, and module adoption
          </p>
        </div>

        <select
          aria-label="Analytics date range"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700"
        >
          <option value="all">All Time</option>
          <option value="30d">Last 30 Days</option>
          <option value="7d">Last 7 Days</option>
        </select>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold text-slate-600">{item.label}</span>
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-3xl font-bold text-slate-900 tabular-nums">{item.value}</div>
              <div className="text-xs text-slate-500">{item.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Plan Distribution & Revenue */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">
            Subscription Plan Distribution &amp; Revenue
          </h2>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.planDistribution}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip />
                <Bar dataKey="businesses" name="Businesses" fill="#28a735" radius={[8, 8, 4, 4]} barSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
            {stats.planDistribution.map((p) => (
              <div key={p.name} className="p-2.5 rounded-xl bg-slate-50">
                <div className="font-semibold text-slate-800">{p.name}</div>
                <div className="text-slate-500 mt-0.5">{p.businesses} org(s) · {formatINR(p.mrr)}/mo</div>
              </div>
            ))}
          </div>
        </div>

        {/* Active vs Inactive / Trial Businesses */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Active vs. Trial &amp; Inactive Businesses</h2>
          <div className="h-[210px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.statusBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {stats.statusBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {stats.statusBreakdown.map((s) => (
              <div key={s.name} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-50">
                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[s.name] }} />
                  {s.name}
                </span>
                <span className="font-semibold text-slate-900 tabular-nums">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Module Adoption & Recorded Feature Usage */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Module Adoption &amp; Feature Usage Across Tenants</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Plan-enabled modules vs. recorded tenant workspace activity (from localStorage usage tracking)
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.moduleStats.map((m) => {
            const pct = stats.total > 0 ? Math.round((m.enabledCount / stats.total) * 100) : 0
            return (
              <div key={m.mod} className="p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900">{m.mod}</span>
                  <span className="text-slate-600 tabular-nums">
                    {m.enabledCount}/{stats.total} tenants ·{' '}
                    {m.accessCount > 0 ? `${m.accessCount} accesses` : 'Not tracked yet'}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-[#28a735]" style={{ width: `${Math.max(4, pct)}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
