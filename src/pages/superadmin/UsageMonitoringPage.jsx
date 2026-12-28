import { useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Search } from 'lucide-react'
import { Badge } from '@/components/ui'
import { normalizeRole } from '@/services/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { usePlatformStore } from '@/store/platformStore'
import { useUserStore } from '@/store/userStore'

export default function UsageMonitoringPage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const moduleUsage = usePlatformStore((s) => s.moduleUsage)
  const users = useUserStore((s) => s.users)

  const [search, setSearch] = useState('')
  const [alertFilter, setAlertFilter] = useState('all')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tenants
      .map((t) => {
        const plan = plans.find((p) => p.id === t.planId) || plans[0]
        const trial = getTrialStatus(t)
        const tenantUsers = users.filter((u) => u.companyId === t.id && u.status === 'active')
        const l1Agents = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L1_AGENT').length
        const l2Agents = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'L2_AGENT').length
        const totalAgents = l1Agents + l2Agents
        const managers = tenantUsers.filter((u) => normalizeRole(u.role, u.tier) === 'MANAGER').length

        const enabledModules = plan?.enabledModules || []
        const tenantModUsage = moduleUsage?.[t.id] || {}
        const trackedModulesCount = Object.keys(tenantModUsage).length
        const totalModuleAccesses = Object.values(tenantModUsage).reduce(
          (sum, entry) => sum + (entry?.count || 0),
          0
        )

        const maxAgents = plan?.maxAgents || t.maxAgents || 15
        const maxDepts = plan?.maxDepartments || t.maxDepartments || 5
        const maxQueues = plan?.maxQueues || t.maxQueues || 5
        const departmentsUsed = t.departmentsUsed || 1
        const queuesUsed = t.queuesUsed || 1

        const agentPct = Math.round((totalAgents / Math.max(1, maxAgents)) * 100)
        const deptPct = Math.round((departmentsUsed / Math.max(1, maxDepts)) * 100)
        const peak = Math.max(agentPct, deptPct)

        const alertState =
          peak >= 100 ? 'Quota Exceeded' : peak >= 80 ? 'Near Limit' : 'Healthy'

        return {
          t,
          plan,
          trial,
          l1Agents,
          l2Agents,
          totalAgents,
          managers,
          maxAgents,
          availableAgents: Math.max(0, maxAgents - totalAgents),
          enabledModules,
          trackedModulesCount,
          totalModuleAccesses,
          departmentsUsed,
          maxDepts,
          queuesUsed,
          maxQueues,
          agentPct: Math.min(100, agentPct),
          alertState,
        }
      })
      .filter((r) => {
        if (alertFilter !== 'all' && r.alertState !== alertFilter) return false
        if (!q) return true
        return r.t.name.toLowerCase().includes(q) || (r.plan?.name || '').toLowerCase().includes(q)
      })
  }, [tenants, plans, users, moduleUsage, search, alertFilter])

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
          Monitor enabled modules, recorded module activity, active Managers, L1/L2 agents, and plan quotas
        </p>
      </div>

      {/* Warning Alert Banner */}
      {warningCount > 0 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{warningCount} organization(s) have reached &ge;80% or exceeded their plan quota.</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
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

      {/* Quota Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-4">Business &amp; Plan</th>
                <th className="py-3.5 px-4">Trial / Sub Status</th>
                <th className="py-3.5 px-4">Active Managers / L1 / L2</th>
                <th className="py-3.5 px-4">Enabled Modules &amp; Usage</th>
                <th className="py-3.5 px-4 min-w-[180px]">Agent Quota vs Limit</th>
                <th className="py-3.5 px-4">Depts / Queues</th>
                <th className="py-3.5 px-4">Quota Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {rows.map((r) => (
                <tr key={r.t.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 px-4">
                    <div className="font-semibold text-slate-900 text-sm">{r.t.name}</div>
                    <div className="text-slate-500 mt-0.5">{r.plan?.name || r.t.plan} Plan</div>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    <Badge tone={r.trial.isExpired ? 'amber' : r.trial.isTrial ? 'sky' : 'emerald'}>
                      {r.trial.isExpired
                        ? 'Expired Trial'
                        : r.trial.isTrial
                        ? `Trial (${r.trial.daysRemaining}d left)`
                        : r.t.status === 'active'
                        ? 'Active Subscription'
                        : 'Suspended'}
                    </Badge>
                  </td>
                  <td className="py-4 px-4 text-slate-700 space-y-0.5 whitespace-nowrap">
                    <div>
                      <strong>{r.managers}</strong> Manager · <strong>{r.l1Agents}</strong> L1 ·{' '}
                      <strong>{r.l2Agents}</strong> L2
                    </div>
                    <div className="text-slate-500">Total active agents: {r.totalAgents}</div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-medium text-slate-800">
                      {r.enabledModules.length} modules enabled
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {r.totalModuleAccesses > 0
                        ? `${r.totalModuleAccesses} session(s) across ${r.trackedModulesCount} module(s)`
                        : 'Module activity: Not recorded yet'}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-medium text-slate-800 tabular-nums">
                      {r.totalAgents} / {r.maxAgents} ({r.availableAgents} avail)
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            r.agentPct >= 100 ? 'bg-rose-500' : r.agentPct >= 80 ? 'bg-amber-500' : 'bg-[#28a735]'
                          }`}
                          style={{ width: `${Math.max(4, r.agentPct)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-600 tabular-nums w-8 text-right">
                        {r.agentPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap text-slate-700">
                    <div>{r.departmentsUsed}/{r.maxDepts} depts</div>
                    <div className="text-slate-500">{r.queuesUsed}/{r.maxQueues} queues</div>
                  </td>
                  <td className="py-4 px-4 whitespace-nowrap">
                    {r.alertState === 'Quota Exceeded' ? (
                      <Badge tone="rose">
                        <AlertTriangle className="w-3 h-3 mr-1 inline" /> Quota Exceeded
                      </Badge>
                    ) : r.alertState === 'Near Limit' ? (
                      <Badge tone="amber">
                        <AlertCircle className="w-3 h-3 mr-1 inline" /> Near Limit
                      </Badge>
                    ) : (
                      <Badge tone="emerald">
                        <CheckCircle2 className="w-3 h-3 mr-1 inline" /> Healthy
                      </Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
