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
import { useSelector } from 'react-redux'
import { formatINR } from '@/utils/helpers/formatters'
import { Badge, Button } from '@/components/elements'

function StatusPill({ status, isExpired }) {
  if (isExpired) {
    return (
      <span className="inline-row text-11px rounded-full medium gap-1-warning-700 superadmin-dashboard-expired-trial-label">
        <AlertTriangle className="icon-xs" /> Expired Trial
      </span>
    )
  }
  if (status === 'trial') {
    return (
      <span className="inline-row text-11px rounded-full medium bg-sky-50-sky-700 superadmin-dashboard-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-row text-11px rounded-full medium bg-danger-50 superadmin-dashboard-suspended-label">
        Suspended
      </span>
    )
  }
  if (status === 'pending') return <Badge tone="amber">Pending</Badge>
  return (
    <span className="inline-row text-11px rounded-full medium text-success-700 superadmin-dashboard-active-label">
      <CheckCircle2 className="icon-xs" /> Active
    </span>
  )
}

export default function PlatformDashboardPage() {
  const navigate = useNavigate()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices)
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests)
  const auditLogs = useSelector((s) => s.platform.auditLogs)
  const leads = useSelector((s) => s.platform.leads)
  const mrrSeries = useSelector((s) => s.platform.mrrSeries)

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
      label: 'Pending Plan Requests',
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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">
            ASKEVA Platform Dashboard
          </h1>
        </div>

        <div className="row gap-2-5">
          <Button
            onClick={() => navigate('/superadmin/companies')}
            variant="primary"
            size="sm"
            leftIcon={<Plus className="icon-sm" />}
          >
            Onboard Business
          </Button>
          <Button
            onClick={() => navigate('/superadmin/analytics')}
            variant="secondary"
            size="sm"
            leftIcon={<TrendingUp className="icon-sm" />}
          >
            Platform Analytics
          </Button>
        </div>
      </div>

      {/* 7 Platform KPI Cards (No tenant ticket data) */}
      <div className="grid-1 gap-4 stat-grid">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.label}
              className="p-5-bg-surface-shadow rounded-4-border-80 between stack-column gap-2-5"
            >
              <div className="row-top between gap-2">
                <span className="text-small text-muted text-semibold">{item.label}</span>
                <span className={`superadmin-dashboard-label ${item.bg}`}>
                  <Icon className="icon-md" />
                </span>
              </div>
              <div className="bold-tabular-strong text-3xl">{item.value}</div>
              <div className="text-small text-muted">{item.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Business Growth + Plan Distribution */}
      <div className="grid-1 gap-5 wide-grid">
        <div className="rounded-4-border-80 p-6-bg-surface-shadow stack-column superadmin-dashboard-business-mrr-growth-card">
          <div className="row between mb-4">
            <div>
              <h2 className="text-large bold text-strong-2">Business &amp; MRR Growth</h2>
              <p className="text-small text-muted">Monthly recurring revenue trend across onboarded tenants</p>
            </div>
          </div>
          <div className="full-width superadmin-dashboard-block">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mrrSeries} margin={{ top: 20, right: 12, left: -12, bottom: 4 }}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--gray-400)' }} />
                <Tooltip
                  formatter={(v) => [formatINR(v), 'Platform MRR']}
                  contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }}
                />
                <Bar dataKey="mrr" fill="var(--primary)" radius={[8, 8, 4, 4]} barSize={44}>
                  <LabelList
                    dataKey="mrr"
                    position="top"
                    formatter={(v) => formatINR(v)}
                    style={{ fontSize: 10, fill: 'var(--text-title)', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="stack-column-gap-4 rounded-4-border-80 between p-6-bg-surface-shadow superadmin-dashboard-plan-distribution-card">
          <div>
            <h2 className="text-large bold text-strong-2">Plan Distribution</h2>
            <p className="text-small text-muted mt-0-5">Businesses across the 3 ASKEVA plans</p>
          </div>
          <div className="stack-md">
            {planDistribution.map((p) => (
              <div key={p.id} className="field-stack">
                <div className="row text-small between">
                  <span className="text-semibold-title">{p.name}</span>
                  <span className="text-muted medium">{p.count} business(es)</span>
                </div>
                <div className="rounded-full overflow-hidden bg-surface-subtle h-2">
                  <div
                    className="rounded-full smooth-all bg-28a735 h-100"
                    style={{ width: `${Math.max(6, p.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="stack-tight text-small rounded-3 p-3-5 bg-surface-muted superadmin-dashboard-important-pending-actions-panel">
            <div className="text-semibold-title">Important Pending Actions</div>
            <div className="text-secondary">
              • {stats.pendingApprovals} pending plan request(s)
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
      <div className="grid-1 gap-5 wide-grid">
        <div className="table-card superadmin-dashboard-recent-businesses-trials-box">
          <div className="row p-4x6 between border-bottom-light">
            <div>
              <h2 className="text-large bold text-strong-2">Recent Businesses &amp; Trials</h2>
              <p className="text-small text-muted">Organization onboarding and trial windows</p>
            </div>
            <Button
              variant="plain"
              onClick={() => navigate('/superadmin/companies')}
              className="inline-row text-small text-semibold clickable gap-1-primary-dark superadmin-dashboard-navigate-button-3"
            >
              View all <ArrowRight className="icon-sm" />
            </Button>
          </div>
          <div className="divided-list">
            {tenants.slice(0, 5).map((t) => {
              const plan = plans.find((p) => p.id === t.planId)
              const trial = getTrialStatus(t)
              return (
                <div
                  key={t.id}
                  onClick={() => navigate(`/superadmin/companies?tenant=${t.id}`)}
                  className="row between gap-4 clickable smooth superadmin-dashboard-navigate-bar"
                >
                  <div className="can-shrink">
                    <div className="card-title-soft ellipsis">{t.name}</div>
                    <div className="clip-muted text-small">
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

        <div className="table-card superadmin-dashboard-recent-platform-activities-box">
          <div className="row p-4x6 between border-bottom-light">
            <div>
              <h2 className="text-large bold text-strong-2">Recent Platform Activities</h2>
              <p className="text-small text-muted">Latest audited platform events</p>
            </div>
            <Button
              variant="plain"
              onClick={() => navigate('/superadmin/audit')}
              className="inline-row text-small text-semibold clickable gap-1-primary-dark superadmin-dashboard-navigate-button-3"
            >
              Audit Logs <ArrowRight className="icon-sm" />
            </Button>
          </div>
          <div className="divided-list">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="superadmin-dashboard-action-block">
                <div className="text-small text-semibold text-strong-2">{log.action}</div>
                <div className="text-11px text-muted mt-0-5">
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
