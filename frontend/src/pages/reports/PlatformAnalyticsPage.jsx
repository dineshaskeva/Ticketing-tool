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
import { useSelector } from 'react-redux'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { formatINR } from '@/utils/helpers/formatters'
import { Select, StatCard } from '@/components/elements'

const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()

const STATUS_COLORS = {
  Active: 'var(--primary)',
  Trial: 'var(--sky-600)',
  Expired: 'var(--warning-600)',
  Suspended: 'var(--danger-600)',
}

export default function PlatformAnalyticsPage() {
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)
  const moduleUsage = useSelector((s) => s.platform.moduleUsage)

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
      title: 'Business Registrations',
      value: stats.total,
      subtitle: `${stats.active} active · ${stats.activeTrials} in trial`,
      icon: Building2,
      tone: 'emerald',
    },
    {
      title: 'Trial Conversion Rate',
      value: `${stats.conversionRate}%`,
      subtitle: `${stats.active} converted of ${stats.total} businesses`,
      icon: TrendingUp,
      tone: 'emerald',
    },
    {
      title: 'Platform Revenue (MRR)',
      value: stats.mrr,
      subtitle: `Total billed: ${formatINR(stats.paidRevenue)}`,
      formatter: formatINR,
      icon: CreditCard,
      tone: 'sky',
    },
    {
      title: 'Recorded Feature Usage',
      value: stats.totalTrackedEvents,
      subtitle: stats.totalTrackedEvents > 0 ? 'Tracked module sessions' : 'No module sessions recorded yet',
      icon: Activity,
      tone: 'amber',
    },
  ]

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">Platform Analytics</h1>
          <p className="text-body text-muted mt-0-5">
            Business growth, trial conversion, plan distribution, revenue, and module adoption
          </p>
        </div>

        <Select
          bare
          size="small"
          aria-label="Analytics date range"
          value={dateRange}
          onChange={(e) => setDateRange(e.target.value)}
        >
          <option value="all">All Time</option>
          <option value="30d">Last 30 Days</option>
          <option value="7d">Last 7 Days</option>
        </Select>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid-1 gap-4 stat-grid">
        {kpis.map(({ icon: Icon, ...item }, index) => (
          <StatCard key={item.title} {...item} icon={<Icon className="icon-lg" />} index={index} />
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid-1 gap-5 wide-grid">
        {/* Plan Distribution & Revenue */}
        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow main-card">
          <h2 className="text-large bold text-strong-2">
            Subscription Plan Distribution &amp; Revenue
          </h2>
          <div className="full-width platform-analytics-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.planDistribution}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--gray-400)' }} />
                <Tooltip />
                <Bar dataKey="businesses" name="Businesses" fill="var(--primary)" radius={[8, 8, 4, 4]} barSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-small gap-3 pt-2-border-top-light grid-cols-3">
            {stats.planDistribution.map((p) => (
              <div key={p.name} className="p-2-5 rounded-3 bg-surface-muted">
                <div className="text-semibold-title">{p.name}</div>
                <div className="text-muted mt-0-5">{p.businesses} org(s) · {formatINR(p.mrr)}/mo</div>
              </div>
            ))}
          </div>
        </div>

        {/* Active vs Inactive / Trial Businesses */}
        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow platform-analytics-active-vs-trial-card">
          <h2 className="text-large bold text-strong-2">Active vs. Trial &amp; Inactive Businesses</h2>
          <div className="full-width platform-analytics-block-2">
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
          <div className="text-small half-grid-tight">
            {stats.statusBreakdown.map((s) => (
              <div key={s.name} className="row between bg-surface-muted rounded-2 p-1-5x2-5">
                <span className="row gap-1-5 medium text-body-2">
                  <span className="rounded-full size-2-5" style={{ backgroundColor: STATUS_COLORS[s.name] }} />
                  {s.name}
                </span>
                <span className="text-semibold tabular text-strong-2">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Module Adoption & Recorded Feature Usage */}
      <div className="card">
        <div>
          <h2 className="text-large bold text-strong-2">Module Adoption &amp; Feature Usage Across Tenants</h2>
          <p className="text-small text-muted mt-0-5">
            Plan-enabled modules vs. recorded tenant workspace activity (from localStorage usage tracking)
          </p>
        </div>
        <div className="grid-1 gap-4 two-column-grid">
          {stats.moduleStats.map((m) => {
            const pct = stats.total > 0 ? Math.round((m.enabledCount / stats.total) * 100) : 0
            return (
              <div key={m.mod} className="field-stack rounded-3 p-3 platform-analytics-mod-panel">
                <div className="row text-small between gap-2">
                  <span className="text-semibold text-strong-2">{m.mod}</span>
                  <span className="text-secondary tabular">
                    {m.enabledCount}/{stats.total} tenants ·{' '}
                    {m.accessCount > 0 ? `${m.accessCount} accesses` : 'Not tracked yet'}
                  </span>
                </div>
                <div className="rounded-full overflow-hidden bg-surface-subtle h-1-5">
                  <div className="rounded-full bg-28a735 h-100" style={{ width: `${Math.max(4, pct)}%` }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
