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
      iconBg: 'tone-success',
    },
    {
      label: 'Trial Conversion Rate',
      value: `${stats.conversionRate}%`,
      sub: `${stats.active} converted of ${stats.total} businesses`,
      icon: TrendingUp,
      iconBg: 'tone-success',
    },
    {
      label: 'Platform Revenue (MRR)',
      value: formatINR(stats.mrr),
      sub: `Total billed: ${formatINR(stats.paidRevenue)}`,
      icon: CreditCard,
      iconBg: 'tone-sky',
    },
    {
      label: 'Recorded Feature Usage',
      value: stats.totalTrackedEvents,
      sub: stats.totalTrackedEvents > 0 ? 'Tracked module sessions' : 'No module sessions recorded yet',
      icon: Activity,
      iconBg: 'tone-warning',
    },
  ]

  return (
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Platform Analytics</span>
          </div>
          <h1 className="page-title">Platform Analytics</h1>
          <p className="page-subtitle">
            Business growth, trial conversion, plan distribution, revenue, and module adoption
          </p>
        </div>

        <select
          aria-label="Analytics date range"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
          className="platform-analytics-date-range-select"
        >
          <option value="all">All Time</option>
          <option value="30d">Last 30 Days</option>
          <option value="7d">Last 7 Days</option>
        </select>
      </div>

      {/* 4 KPI Cards */}
      <div className="platform-analytics-grid">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className="platform-analytics-label-card"
            >
              <div className="bar-top-wide">
                <span className="text-small-semibold-secondary">{item.label}</span>
                <span
                  className={`platform-analytics-label ${item.iconBg}`}
                >
                  <Icon className="icon-md" />
                </span>
              </div>
              <div className="platform-analytics-value-text">{item.value}</div>
              <div className="text-small-muted">{item.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Charts Grid */}
      <div className="wide-grid">
        {/* Plan Distribution & Revenue */}
        <div className="main-card">
          <h2 className="section-title">
            Subscription Plan Distribution &amp; Revenue
          </h2>
          <div className="platform-analytics-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.planDistribution}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip />
                <Bar dataKey="businesses" name="Businesses" fill="#28a735" radius={[8, 8, 4, 4]} barSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="platform-analytics-grid-2">
            {stats.planDistribution.map((p) => (
              <div key={p.name} className="platform-analytics-name-box">
                <div className="text-semibold-title">{p.name}</div>
                <div className="text-muted-spaced">{p.businesses} org(s) · {formatINR(p.mrr)}/mo</div>
              </div>
            ))}
          </div>
        </div>

        {/* Active vs Inactive / Trial Businesses */}
        <div className="platform-analytics-active-vs-trial-card">
          <h2 className="section-title">Active vs. Trial &amp; Inactive Businesses</h2>
          <div className="platform-analytics-block-2">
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
          <div className="platform-analytics-grid-3">
            {stats.statusBreakdown.map((s) => (
              <div key={s.name} className="platform-analytics-name-box-2">
                <span className="platform-analytics-name-label">
                  <span className="platform-analytics-label-2" style={{ backgroundColor: STATUS_COLORS[s.name] }} />
                  {s.name}
                </span>
                <span className="platform-analytics-value-label">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Module Adoption & Recorded Feature Usage */}
      <div className="card">
        <div>
          <h2 className="section-title">Module Adoption &amp; Feature Usage Across Tenants</h2>
          <p className="text-small-muted-spaced">
            Plan-enabled modules vs. recorded tenant workspace activity (from localStorage usage tracking)
          </p>
        </div>
        <div className="two-column-grid">
          {stats.moduleStats.map((m) => {
            const pct = stats.total > 0 ? Math.round((m.enabledCount / stats.total) * 100) : 0
            return (
              <div key={m.mod} className="platform-analytics-mod-panel">
                <div className="platform-analytics-mod-bar">
                  <span className="text-semibold-strong">{m.mod}</span>
                  <span className="platform-analytics-enabled-count-label">
                    {m.enabledCount}/{stats.total} tenants ·{' '}
                    {m.accessCount > 0 ? `${m.accessCount} accesses` : 'Not tracked yet'}
                  </span>
                </div>
                <div className="platform-analytics-progress">
                  <div className="progress-fill" style={{ width: `${Math.max(4, pct)}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
