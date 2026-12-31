import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeftRight, Eye, MoreVertical, Search } from 'lucide-react'
import { Dropdown } from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useSelector } from 'react-redux'
import { cn } from '@/utils/helpers/cn'

export default function UsageMonitoringPage() {
  const navigate = useNavigate()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | trials
  const [search, setSearch] = useState('')
  const [alertFilter, setAlertFilter] = useState('all')

  const allRows = useMemo(() => {
    return tenants.map((t) => {
      const plan = plans.find((p) => p.id === t.planId) || plans[0]
      const trial = getTrialStatus(t)
      const isTrialAccount = t.status === 'trial' || trial.isTrial || trial.isExpired

      const tenantUsers = users.filter((u) => u.companyId === t.id && u.status === 'active')
      const agents = tenantUsers.filter((u) => isAgentRole(normalizeRole(u.role, u.tier))).length
      const managers = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'MANAGER').length
      const customers = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'CUSTOMER').length

      const tenantTicketsCount = tickets.filter((tk) => tk.companyId === t.id).length
      const maxTicketsPerMonth = plan?.maxTicketsPerMonth || t.maxTicketsPerMonth || 1000
      const maxAgents = plan?.maxAgents || t.maxAgents || 15
      const maxDepts = plan?.maxDepartments || t.maxDepartments || 5
      const maxQueues = plan?.maxQueues || t.maxQueues || 5
      const deptsUsed = t.departmentsUsed || 0
      const queuesUsed = t.queuesUsed || 0

      const messagesSent = t.messagesSent || 0
      const maxMessagesPerMonth = plan?.maxMessagesPerMonth || t.maxMessagesPerMonth || 5000

      const ticketPct = Math.round((tenantTicketsCount / Math.max(1, maxTicketsPerMonth)) * 100)
      const msgPct = Math.round((messagesSent / Math.max(1, maxMessagesPerMonth)) * 100)
      const maxPct = Math.max(ticketPct, msgPct)

      const alertState =
        maxPct >= 100 ? 'Quota Exceeded' : maxPct >= 80 ? 'Near Limit (≥80%)' : 'Healthy'

      return {
        t,
        plan,
        trial,
        isTrialAccount,
        agents,
        managers,
        customers,
        deptsUsed,
        maxDepts,
        queuesUsed,
        maxQueues,
        tenantTicketsCount,
        maxTicketsPerMonth,
        messagesSent,
        maxMessagesPerMonth,
        maxAgents,
        ticketPct: Math.min(100, ticketPct),
        msgPct: Math.min(100, msgPct),
        alertState,
      }
    })
  }, [tenants, plans, users, tickets])

  const tabCounts = useMemo(() => ({
    subscriptions: allRows.filter((r) => !r.isTrialAccount).length,
    trials: allRows.filter((r) => r.isTrialAccount).length,
  }), [allRows])

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return allRows.filter((r) => {
      if (activeTab === 'subscriptions' && r.isTrialAccount) return false
      if (activeTab === 'trials' && !r.isTrialAccount) return false
      if (alertFilter !== 'all' && r.alertState !== alertFilter) return false
      if (!q) return true
      return r.t.name.toLowerCase().includes(q) || (r.plan?.name || '').toLowerCase().includes(q)
    })
  }, [allRows, activeTab, alertFilter, search])

  const warningCount = rows.filter((r) => r.alertState !== 'Healthy').length

  return (
    <div className="stack-lg">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Usage Monitoring</span>
        </div>
        <h1 className="page-title">
          Usage Monitoring
        </h1>
        <p className="text-body text-muted mt-0-5">
          Monitor subscription and trial usage across businesses, logins, tickets, and quota limits
        </p>
      </div>

      {/* Subscriptions / Trials Tabs */}
      <div className="row border-bottom gap-6">
        {[
          { key: 'subscriptions', label: `Subscriptions (${tabCounts.subscriptions})` },
          { key: 'trials', label: `Trials (${tabCounts.trials})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'text-body text-semibold clickable smooth tab-button',
              activeTab === tab.key
                ? 'tab-current'
                : 'text-muted hover-strong tab-idle-strong'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Warning Alert Banner */}
      {warningCount > 0 && (
        <div className="row text-small medium rounded-3 gap-2-5 usage-monitoring-warning-count-panel">
          <AlertCircle className="icon-md no-shrink-warning-600" />
          <span>{warningCount} organization(s) have reached &ge;80% or exceeded their plan quota.</span>
        </div>
      )}

      {/* Tabular Usage Table with Inline Toolbar (Image 4 style) */}
      <div className="table-card">
        <div className="row border-bottom gap-3 wrap p-3-5">
          <div className="relative-full-width search-box-fixed">
            <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business or plan..."
              className="input input-sm full-width-pl-9"
            />
          </div>
          <select
            value={alertFilter}
            onChange={(e) => setAlertFilter(e.target.value)}
            className="input input-sm"
          >
            <option value="all">All Quota States</option>
            <option value="Healthy">Healthy</option>
            <option value="Near Limit (≥80%)">Near Limit (&ge;80%)</option>
            <option value="Quota Exceeded">Quota Exceeded</option>
          </select>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-body-2 askeva-table-head">
                <th className="data-cell">Business</th>
                <th className="data-cell">Depts / Agents / Queues</th>
                <th className="data-cell usage-monitoring-monthly-tickets-live-table-heading">Monthly Tickets (Live)</th>
                <th className="data-cell usage-monitoring-monthly-tickets-live-table-heading">Messaging Quota (Live)</th>
                <th className="data-cell">Alert State</th>
                <th className="text-right data-cell">Action</th>
              </tr>
            </thead>
            <tbody className="divided-list text-small">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center-muted pt-10-pb-10">
                    No {activeTab} records match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.t.id} className="hover-bg-surface-muted-70 smooth">
                    <td className="p-4">
                      <div className="card-title-soft">{r.t.name}</div>
                      <div className="text-11px text-muted mt-0-5">
                        {r.isTrialAccount
                          ? `14-Day Trial (${r.trial.daysRemaining}d left)`
                          : `${r.plan?.name || r.t.plan} Plan`}
                      </div>
                    </td>
                    <td className="nowrap p-4 text-body-2">
                      <div>
                        <strong>{r.deptsUsed}/{r.maxDepts}</strong> depts · <strong>{r.agents}/{r.maxAgents}</strong> agents
                      </div>
                      <div className="text-muted mt-0-5">
                        <strong>{r.queuesUsed}/{r.maxQueues}</strong> queues · <strong>{r.customers}</strong> customers
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="field-stack">
                        <div className="text-semibold-title">
                          {r.tenantTicketsCount.toLocaleString()} / {r.maxTicketsPerMonth.toLocaleString()}
                        </div>
                        <div className="row gap-2">
                          <div className="rounded-full overflow-hidden fill-space bg-surface-subtle h-1-5">
                            <div
                              className={`usage-monitoring-block ${
                                r.ticketPct >= 100
                                  ? 'bar-danger'
                                  : r.ticketPct >= 80
                                  ? 'bar-warning'
                                  : 'bar-primary'
                              }`}
                              style={{ width: `${r.ticketPct}%` }}
                            />
                          </div>
                          <span className="text-right text-11px text-muted medium usage-monitoring-ticket-pct-label">
                            {r.ticketPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="field-stack">
                        <div className="text-semibold-title">
                          {r.messagesSent.toLocaleString()} / {r.maxMessagesPerMonth.toLocaleString()}
                        </div>
                        <div className="row gap-2">
                          <div className="rounded-full overflow-hidden fill-space bg-surface-subtle h-1-5">
                            <div
                              className={`usage-monitoring-block ${
                                r.msgPct >= 100
                                  ? 'bar-danger'
                                  : r.msgPct >= 80
                                  ? 'bar-warning'
                                  : 'bar-primary'
                              }`}
                              style={{ width: `${r.msgPct}%` }}
                            />
                          </div>
                          <span className="text-right text-11px text-muted medium usage-monitoring-ticket-pct-label">
                            {r.msgPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="nowrap p-4">
                      <span
                        className={cn(
                          'inline-row text-11px text-semibold rounded-2 p-1x2-5',
                          r.alertState === 'Quota Exceeded'
                            ? 'bg-danger-50 text-danger-700 outlined usage-monitoring-alert-state-label-quota-exceeded'
                            : r.alertState === 'Near Limit (≥80%)'
                            ? 'text-warning-700 bg-warning-50 outlined usage-monitoring-alert-state-label-near-limit'
                            : 'text-success-700 outlined usage-monitoring-alert-state-label-not-near-limit'
                        )}
                      >
                        {r.alertState}
                      </span>
                    </td>
                    <td className="text-right nowrap p-4">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                          >
                            <MoreVertical className="icon-md" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Business Details',
                            icon: <Eye className="icon-md" />,
                            onClick: () => navigate(`/superadmin/companies?tenant=${r.t.id}`),
                          },
                          {
                            label: 'Manage Subscription',
                            icon: <ArrowLeftRight className="icon-md" />,
                            onClick: () => navigate('/superadmin/subscriptions'),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
