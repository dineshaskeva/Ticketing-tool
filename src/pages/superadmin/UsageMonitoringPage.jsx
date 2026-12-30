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
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Usage Monitoring</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Usage Monitoring
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitor subscription and trial usage across businesses, logins, tickets, and quota limits
        </p>
      </div>

      {/* Subscriptions / Trials Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        {[
          { key: 'subscriptions', label: `Subscriptions (${tabCounts.subscriptions})` },
          { key: 'trials', label: `Trials (${tabCounts.trials})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'pb-2.5 text-sm font-semibold border-b-2 transition-colors cursor-pointer',
              activeTab === tab.key
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Warning Alert Banner */}
      {warningCount > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{warningCount} organization(s) have reached &ge;80% or exceeded their plan quota.</span>
        </div>
      )}

      {/* Tabular Usage Table with Inline Toolbar (Image 4 style) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search business or plan..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
          <select
            value={alertFilter}
            onChange={(e) => setAlertFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-white"
          >
            <option value="all">All Quota States</option>
            <option value="Healthy">Healthy</option>
            <option value="Near Limit (≥80%)">Near Limit (&ge;80%)</option>
            <option value="Quota Exceeded">Quota Exceeded</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business</th>
                <th className="py-3.5 px-4">Depts / Agents / Queues</th>
                <th className="py-3.5 px-4 min-w-[190px]">Monthly Tickets (Live)</th>
                <th className="py-3.5 px-4 min-w-[190px]">Messaging Quota (Live)</th>
                <th className="py-3.5 px-4">Alert State</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No {activeTab} records match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{r.t.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {r.isTrialAccount
                          ? `14-Day Trial (${r.trial.daysRemaining}d left)`
                          : `${r.plan?.name || r.t.plan} Plan`}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      <div>
                        <strong>{r.deptsUsed}/{r.maxDepts}</strong> depts · <strong>{r.agents}/{r.maxAgents}</strong> agents
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        <strong>{r.queuesUsed}/{r.maxQueues}</strong> queues · <strong>{r.customers}</strong> customers
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="font-semibold text-slate-800">
                          {r.tenantTicketsCount.toLocaleString()} / {r.maxTicketsPerMonth.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                r.ticketPct >= 100
                                  ? 'bg-rose-500'
                                  : r.ticketPct >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-brand-600'
                              }`}
                              style={{ width: `${r.ticketPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 w-8 text-right">
                            {r.ticketPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="font-semibold text-slate-800">
                          {r.messagesSent.toLocaleString()} / {r.maxMessagesPerMonth.toLocaleString()}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                r.msgPct >= 100
                                  ? 'bg-rose-500'
                                  : r.msgPct >= 80
                                  ? 'bg-amber-500'
                                  : 'bg-brand-600'
                              }`}
                              style={{ width: `${r.msgPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 w-8 text-right">
                            {r.msgPct}%
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold',
                          r.alertState === 'Quota Exceeded'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : r.alertState === 'Near Limit (≥80%)'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-lime-50 text-emerald-700 border border-emerald-200/70'
                        )}
                      >
                        {r.alertState}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right whitespace-nowrap">
                      <Dropdown
                        trigger={
                          <button
                            type="button"
                            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'View Business Details',
                            icon: <Eye className="w-4 h-4" />,
                            onClick: () => navigate(`/superadmin/companies?tenant=${r.t.id}`),
                          },
                          {
                            label: 'Manage Subscription',
                            icon: <ArrowLeftRight className="w-4 h-4" />,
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
