import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowLeftRight, Eye, MoreVertical, Search } from 'lucide-react'
import { Dropdown } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'

export default function UsageMonitoringPage() {
  const navigate = useNavigate()
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)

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
        <div className="stat-label">
          Super Admin <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">Usage Monitoring</span>
        </div>
        <h1 className="page-title">
          Usage Monitoring
        </h1>
        <p className="page-subtitle">
          Monitor subscription and trial usage across businesses, logins, tickets, and quota limits
        </p>
      </div>

      {/* Subscriptions / Trials Tabs */}
      <div className="tab-bar">
        {[
          { key: 'subscriptions', label: `Subscriptions (${tabCounts.subscriptions})` },
          { key: 'trials', label: `Trials (${tabCounts.trials})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'tab-button',
              activeTab === tab.key
                ? 'tab-current'
                : 'tab-idle-strong'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Warning Alert Banner */}
      {warningCount > 0 && (
        <div className="usage-monitoring-warning-count-panel">
          <AlertCircle className="usage-monitoring-alert-circle-icon" />
          <span>{warningCount} organization(s) have reached &ge;80% or exceeded their plan quota.</span>
        </div>
      )}

      {/* Tabular Usage Table with Inline Toolbar (Image 4 style) */}
      <div className="table-card">
        <div className="usage-monitoring-quota-states-row">
          <div className="search-box-fixed">
            <Search className="search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business or plan..."
              className="search-input"
            />
          </div>
          <select
            value={alertFilter}
            onChange={(e) => setAlertFilter(e.target.value)}
            className="filter-select-plain"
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
                <th className="usage-monitoring-monthly-tickets-live-table-heading">Monthly Tickets (Live)</th>
                <th className="usage-monitoring-monthly-tickets-live-table-heading">Messaging Quota (Live)</th>
                <th className="data-cell">Alert State</th>
                <th className="data-cell-right">Action</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty">
                    No {activeTab} records match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.t.id} className="data-row">
                    <td className="usage-monitoring-name-table-cell">
                      <div className="card-title-soft">{r.t.name}</div>
                      <div className="text-tiny-muted-spaced">
                        {r.isTrialAccount
                          ? `14-Day Trial (${r.trial.daysRemaining}d left)`
                          : `${r.plan?.name || r.t.plan} Plan`}
                      </div>
                    </td>
                    <td className="usage-monitoring-depts-table-cell">
                      <div>
                        <strong>{r.deptsUsed}/{r.maxDepts}</strong> depts · <strong>{r.agents}/{r.maxAgents}</strong> agents
                      </div>
                      <div className="text-muted-spaced">
                        <strong>{r.queuesUsed}/{r.maxQueues}</strong> queues · <strong>{r.customers}</strong> customers
                      </div>
                    </td>
                    <td className="usage-monitoring-name-table-cell">
                      <div className="field-stack">
                        <div className="text-semibold-title">
                          {r.tenantTicketsCount.toLocaleString()} / {r.maxTicketsPerMonth.toLocaleString()}
                        </div>
                        <div className="row">
                          <div className="usage-monitoring-progress">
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
                          <span className="usage-monitoring-ticket-pct-label">
                            {r.ticketPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="usage-monitoring-name-table-cell">
                      <div className="field-stack">
                        <div className="text-semibold-title">
                          {r.messagesSent.toLocaleString()} / {r.maxMessagesPerMonth.toLocaleString()}
                        </div>
                        <div className="row">
                          <div className="usage-monitoring-progress">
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
                          <span className="usage-monitoring-ticket-pct-label">
                            {r.msgPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="usage-monitoring-alert-state-table-cell">
                      <span
                        className={cn(
                          'usage-monitoring-alert-state-label',
                          r.alertState === 'Quota Exceeded'
                            ? 'usage-monitoring-alert-state-label-quota-exceeded'
                            : r.alertState === 'Near Limit (≥80%)'
                            ? 'usage-monitoring-alert-state-label-near-limit'
                            : 'usage-monitoring-alert-state-label-not-near-limit'
                        )}
                      >
                        {r.alertState}
                      </span>
                    </td>
                    <td className="usage-monitoring-table-cell">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="icon-button"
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
