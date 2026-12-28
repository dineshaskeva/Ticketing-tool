import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  DollarSign,
  Plus,
  Store,
  TrendingUp,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { formatINR } from '@/utils/formatters'

function StatusPill({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-medium">
        <AlertTriangle className="w-3 h-3" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-medium">
        <Clock className="w-3 h-3" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-medium">
        Suspended
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
      <CheckCircle2 className="w-3 h-3" /> Active
    </span>
  )
}

export default function SuperadminDashboardPage() {
  const navigate = useNavigate()
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices)
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const auditLogs = usePlatformStore((s) => s.auditLogs)
  const leads = usePlatformStore((s) => s.leads)
  const mrrSeries = usePlatformStore((s) => s.mrrSeries)

  const stats = useMemo(() => {
    const active = tenants.filter((t) => t.status === 'active')
    const trialList = tenants.filter((t) => t.status === 'trial')
    const expiredTrials = trialList.filter((t) => getTrialStatus(t).isExpired)
    const activeTrials = trialList.filter((t) => !getTrialStatus(t).isExpired)
    const pendingApprovals = (subscriptionRequests || []).filter((r) => r.status === 'pending').length

    const paidInvoicesRevenue = invoices
      .filter((i) => i.status === 'Paid')
      .reduce((sum, i) => sum + (Number(i.amount) || 0), 0)

    const mrr = active.reduce((sum, t) => {
      const p = plans.find((x) => x.id === t.planId)
      return sum + (p?.monthlyPrice || 0)
    }, 0)

    const conversionRate =
      tenants.length > 0 ? Math.round((active.length / tenants.length) * 100) : 0

    return {
      totalTenants: tenants.length,
      activeCount: active.length,
      trialCount: activeTrials.length,
      expiredTrialCount: expiredTrials.length,
      paidBusinesses: active.length,
      pendingApprovals,
      platformRevenue: paidInvoicesRevenue || mrr,
      mrr,
      conversionRate,
      qualifiedLeads: (leads || []).filter((l) => l.status === 'Qualified').length,
    }
  }, [tenants, plans, invoices, subscriptionRequests, leads])

  const planDistribution = useMemo(() => {
    const maxCount = Math.max(
      1,
      ...plans.map((p) => tenants.filter((t) => t.planId === p.id).length)
    )
    return plans.map((p) => {
      const count = tenants.filter((t) => t.planId === p.id).length
      return {
        id: p.id,
        name: p.name,
        count,
        pct: Math.round((count / maxCount) * 100),
      }
    })
  }, [plans, tenants])

  const kpis = [
    {
      label: 'Total Businesses',
      value: stats.totalTenants,
      sub: `${stats.activeCount} active · ${stats.trialCount} trial`,
      icon: Store,
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Active Businesses',
      value: stats.activeCount,
      sub: `${stats.conversionRate}% trial conversion rate`,
      icon: CheckCircle2,
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Trial Businesses',
      value: stats.trialCount,
      sub: 'Active 14-day free trials',
      icon: Clock,
      bg: 'bg-sky-50 text-sky-600 border-sky-100',
    },
    {
      label: 'Expired Trials',
      value: stats.expiredTrialCount,
      sub: 'Require follow-up or conversion',
      icon: AlertTriangle,
      bg: 'bg-amber-50 text-amber-600 border-amber-100',
    },
    {
      label: 'Paid Businesses',
      value: stats.paidBusinesses,
      sub: `${formatINR(stats.mrr)}/mo recurring`,
      icon: CreditCard,
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
    {
      label: 'Pending Subscription Approvals',
      value: stats.pendingApprovals,
      sub: 'Awaiting Super Admin review',
      icon: Activity,
      bg: 'bg-purple-50 text-purple-600 border-purple-100',
    },
    {
      label: 'Platform Revenue',
      value: formatINR(stats.platformRevenue),
      sub: 'Verified paid invoices & MRR',
      icon: DollarSign,
      bg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Dashboard</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            ASKEVA Platform Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            SaaS business growth, 14-day trial pipeline, and platform adoption overview
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/superadmin/companies')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Onboard Business
          </button>
          <button
            type="button"
            onClick={() => navigate('/superadmin/analytics')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <TrendingUp className="w-3.5 h-3.5" /> Platform Analytics
          </button>
        </div>
      </div>

      {/* 7 Platform KPI Cards (No tenant ticket data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">{item.label}</span>
                <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.bg}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-bold text-slate-900 tabular-nums">{item.value}</div>
              <div className="text-xs text-slate-500">{item.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Business Growth + Plan Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Business &amp; MRR Growth</h2>
              <p className="text-xs text-slate-500">Monthly recurring revenue trend across onboarded tenants</p>
            </div>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mrrSeries} margin={{ top: 20, right: 12, left: -12, bottom: 4 }}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  formatter={(v) => [formatINR(v), 'Platform MRR']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                />
                <Bar dataKey="mrr" fill="#28a735" radius={[8, 8, 4, 4]} barSize={44}>
                  <LabelList
                    dataKey="mrr"
                    position="top"
                    formatter={(v) => formatINR(v)}
                    style={{ fontSize: 10, fill: '#1e293b', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Plan Distribution</h2>
            <p className="text-xs text-slate-500 mt-0.5">Businesses across the 3 ASKEVA plans</p>
          </div>
          <div className="space-y-4">
            {planDistribution.map((p) => (
              <div key={p.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{p.name}</span>
                  <span className="font-medium text-slate-500">{p.count} business(es)</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#28a735] transition-all"
                    style={{ width: `${Math.max(6, p.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs space-y-1">
            <div className="font-semibold text-slate-800">Important Pending Actions</div>
            <div className="text-slate-600">
              • {stats.pendingApprovals} pending subscription approval(s)
            </div>
            <div className="text-slate-600">
              • {stats.qualifiedLeads} qualified SaaS lead(s) ready to onboard
            </div>
            <div className="text-slate-600">
              • {stats.expiredTrialCount} expired trial(s) requiring follow-up
            </div>
          </div>
        </div>
      </div>

      {/* Onboarded Businesses + Recent Platform Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Businesses &amp; Trials</h2>
              <p className="text-xs text-slate-500">Organization onboarding and trial windows</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/superadmin/companies')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 cursor-pointer"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {tenants.slice(0, 5).map((t) => {
              const plan = plans.find((p) => p.id === t.planId)
              const trial = getTrialStatus(t)
              return (
                <div
                  key={t.id}
                  onClick={() => navigate(`/superadmin/companies?tenant=${t.id}`)}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{t.name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {t.ownerName} ({t.ownerEmail}) · {plan?.name || t.plan}
                      {trial.isTrial ? ` · ${trial.daysRemaining}d left` : ''}
                    </div>
                  </div>
                  <StatusPill status={t.status} isExpired={trial.isExpired} />
                </div>
              )
            })}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent Platform Activities</h2>
              <p className="text-xs text-slate-500">Latest audited platform events</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/superadmin/audit')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-800 cursor-pointer"
            >
              Audit Logs <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="px-6 py-3.5">
                <div className="text-xs font-semibold text-slate-900">{log.action}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {log.actor} · {log.context} · {log.timestamp}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
