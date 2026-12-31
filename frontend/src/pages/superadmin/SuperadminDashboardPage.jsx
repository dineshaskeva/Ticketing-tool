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
import { formatINR } from '@/utils/helpers/formatters'

function StatusPill({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="superadmin-dashboard-expired-trial-label">
        <AlertTriangle className="icon-xs" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="superadmin-dashboard-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="superadmin-dashboard-suspended-label">
        Suspended
      </span>
    )
  }
  return (
    <span className="superadmin-dashboard-active-label">
      <CheckCircle2 className="icon-xs" /> Active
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
      bg: 'tone-success',
    },
    {
      label: 'Active Businesses',
      value: stats.activeCount,
      sub: `${stats.conversionRate}% trial conversion rate`,
      icon: CheckCircle2,
      bg: 'tone-success',
    },
    {
      label: 'Trial Businesses',
      value: stats.trialCount,
      sub: 'Active 14-day free trials',
      icon: Clock,
      bg: 'tone-sky',
    },
    {
      label: 'Expired Trials',
      value: stats.expiredTrialCount,
      sub: 'Require follow-up or conversion',
      icon: AlertTriangle,
      bg: 'tone-warning',
    },
    {
      label: 'Paid Businesses',
      value: stats.paidBusinesses,
      sub: `${formatINR(stats.mrr)}/mo recurring`,
      icon: CreditCard,
      bg: 'tone-success',
    },
    {
      label: 'Pending Subscription Approvals',
      value: stats.pendingApprovals,
      sub: 'Awaiting Super Admin review',
      icon: Activity,
      bg: 'superadmin-dashboard-pending-subscription-approvals-bg',
    },
    {
      label: 'Platform Revenue',
      value: formatINR(stats.platformRevenue),
      sub: 'Verified paid invoices & MRR',
      icon: DollarSign,
      bg: 'tone-success',
    },
  ]

  return (
    <div className="stack-xl">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">
            ASKEVA Platform Dashboard
          </h1>
        </div>

        <div className="row-md">
          <button
            type="button"
            onClick={() => navigate('/superadmin/companies')}
            className="superadmin-dashboard-navigate-button"
          >
            <Plus className="icon-sm" /> Onboard Business
          </button>
          <button
            type="button"
            onClick={() => navigate('/superadmin/analytics')}
            className="superadmin-dashboard-navigate-button-2"
          >
            <TrendingUp className="icon-sm" /> Platform Analytics
          </button>
        </div>
      </div>

      {/* 7 Platform KPI Cards (No tenant ticket data) */}
      <div className="stat-grid">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className="superadmin-dashboard-label-card"
            >
              <div className="bar-top">
                <span className="text-small-semibold-muted">{item.label}</span>
                <span className={`superadmin-dashboard-label ${item.bg}`}>
                  <Icon className="icon-md" />
                </span>
              </div>
              <div className="stat-number">{item.value}</div>
              <div className="text-small-muted">{item.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Business Growth + Plan Distribution */}
      <div className="wide-grid">
        <div className="superadmin-dashboard-business-mrr-growth-card">
          <div className="superadmin-dashboard-business-mrr-growth-bar">
            <div>
              <h2 className="section-title">Business &amp; MRR Growth</h2>
              <p className="text-small-muted">Monthly recurring revenue trend across onboarded tenants</p>
            </div>
          </div>
          <div className="superadmin-dashboard-block">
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

        <div className="superadmin-dashboard-plan-distribution-card">
          <div>
            <h2 className="section-title">Plan Distribution</h2>
            <p className="text-small-muted-spaced">Businesses across the 3 ASKEVA plans</p>
          </div>
          <div className="stack-md">
            {planDistribution.map((p) => (
              <div key={p.id} className="field-stack">
                <div className="bar-small-text">
                  <span className="text-semibold-title">{p.name}</span>
                  <span className="superadmin-dashboard-count-label">{p.count} business(es)</span>
                </div>
                <div className="progress-track">
                  <div
                    className="superadmin-dashboard-box"
                    style={{ width: `${Math.max(6, p.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="superadmin-dashboard-important-pending-actions-panel">
            <div className="text-semibold-title">Important Pending Actions</div>
            <div className="text-secondary">
              • {stats.pendingApprovals} pending subscription approval(s)
            </div>
            <div className="text-secondary">
              • {stats.qualifiedLeads} qualified SaaS lead(s) ready to onboard
            </div>
            <div className="text-secondary">
              • {stats.expiredTrialCount} expired trial(s) requiring follow-up
            </div>
          </div>
        </div>
      </div>

      {/* Onboarded Businesses + Recent Platform Activities */}
      <div className="wide-grid">
        <div className="superadmin-dashboard-recent-businesses-trials-box">
          <div className="superadmin-dashboard-recent-businesses-trials-bar">
            <div>
              <h2 className="section-title">Recent Businesses &amp; Trials</h2>
              <p className="text-small-muted">Organization onboarding and trial windows</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/superadmin/companies')}
              className="superadmin-dashboard-navigate-button-3"
            >
              View all <ArrowRight className="icon-sm" />
            </button>
          </div>
          <div className="divided-list">
            {tenants.slice(0, 5).map((t) => {
              const plan = plans.find((p) => p.id === t.planId)
              const trial = getTrialStatus(t)
              return (
                <div
                  key={t.id}
                  onClick={() => navigate(`/superadmin/companies?tenant=${t.id}`)}
                  className="superadmin-dashboard-navigate-bar"
                >
                  <div className="can-shrink">
                    <div className="text-medium-semibold-strong-clipped">{t.name}</div>
                    <div className="text-small-muted-clipped">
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

        <div className="superadmin-dashboard-recent-platform-activities-box">
          <div className="superadmin-dashboard-recent-businesses-trials-bar">
            <div>
              <h2 className="section-title">Recent Platform Activities</h2>
              <p className="text-small-muted">Latest audited platform events</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/superadmin/audit')}
              className="superadmin-dashboard-navigate-button-3"
            >
              Audit Logs <ArrowRight className="icon-sm" />
            </button>
          </div>
          <div className="divided-list">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="superadmin-dashboard-action-block">
                <div className="text-small-semibold-strong">{log.action}</div>
                <div className="text-tiny-muted-spaced">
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
