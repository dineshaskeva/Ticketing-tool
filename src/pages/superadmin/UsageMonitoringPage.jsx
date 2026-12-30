import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Search } from 'lucide-react'
import { Badge } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'

export default function UsageMonitoringPage() {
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

      const ticketPct = Math.round((tenantTicketsCount / Math.max(1, maxTicketsPerMonth)) * 100)

      const alertState =
        ticketPct >= 100 ? 'Quota Exceeded' : ticketPct >= 80 ? 'Near Limit' : 'Healthy'

      return {
        t,
        plan,
        trial,
        isTrialAccount,
        agents,
        managers,
        customers,
        tenantTicketsCount,
        maxTicketsPerMonth,
        maxAgents,
        quotaPct: Math.min(100, ticketPct),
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
            <option value="Near Limit">Near Limit (&ge;80%)</option>
            <option value="Quota Exceeded">Quota Exceeded</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business</th>
                <th className="py-3.5 px-4">Plan</th>
                <th className="py-3.5 px-4">Customers / Agents / Managers</th>
                <th className="py-3.5 px-4">Tickets (Plan-wise)</th>
                <th className="py-3.5 px-4 min-w-[200px]">Quota Limit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    No {activeTab} records match your filters.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-900 text-sm">{r.t.name}</div>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      {r.isTrialAccount ? (
                        <Badge tone="sky">
                          14-Day Trial ({r.trial.daysRemaining}d left)
                        </Badge>
                      ) : (
                        <Badge tone="emerald">{r.plan?.name || r.t.plan}</Badge>
                      )}
                    </td>
                    <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                      <strong>{r.customers}</strong> Customers · <strong>{r.agents}</strong> Agents ·{' '}
                      <strong>{r.managers}</strong> Manager
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {r.tenantTicketsCount}
                      </span>{' '}
                      <span className="text-slate-500">/ {r.maxTicketsPerMonth}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-700">
                            {r.tenantTicketsCount}/{r.maxTicketsPerMonth} tickets ({r.quotaPct}%)
                          </span>
                          <Badge
                            tone={
                              r.alertState === 'Quota Exceeded'
                                ? 'rose'
                                : r.alertState === 'Near Limit'
                                ? 'amber'
                                : 'emerald'
                            }
                          >
                            {r.alertState === 'Healthy' && <CheckCircle2 className="w-3 h-3 mr-1 inline" />}
                            {r.alertState === 'Near Limit' && <AlertTriangle className="w-3 h-3 mr-1 inline" />}
                            {r.alertState === 'Quota Exceeded' && <AlertCircle className="w-3 h-3 mr-1 inline" />}
                            {r.alertState}
                          </Badge>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              r.quotaPct >= 100
                                ? 'bg-rose-500'
                                : r.quotaPct >= 80
                                ? 'bg-amber-500'
                                : 'bg-brand-600'
                            }`}
                            style={{ width: `${Math.max(4, r.quotaPct)}%` }}
                          />
                        </div>
                      </div>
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
