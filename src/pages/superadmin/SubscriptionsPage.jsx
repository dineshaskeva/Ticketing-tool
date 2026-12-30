import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock, MoreVertical, Power, XCircle } from 'lucide-react'
import { Badge, Button, Dropdown, Modal } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

function AccountStateBadge({ status }) {
  if (status === 'trial') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-medium">
        <Clock className="w-3 h-3" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium">
        <Ban className="w-3 h-3" /> Suspended
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-medium">
      <CheckCircle2 className="w-3 h-3" /> Active
    </span>
  )
}

export default function SubscriptionsPage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const integrationRequests = usePlatformStore((s) => s.integrationRequests) || []
  const assignTenantPlan = usePlatformStore((s) => s.assignTenantPlan)
  const toggleTenantStatus = usePlatformStore((s) => s.toggleTenantStatus)
  const resolveIntegrationRequest = usePlatformStore((s) => s.resolveIntegrationRequest)

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | integrations
  const [editingTenant, setEditingTenant] = useState(null)
  const [nextPlanId, setNextPlanId] = useState('')
  const [billingCycle, setBillingCycle] = useState('Monthly')

  const openChangeModal = (tenant) => {
    setEditingTenant(tenant)
    setNextPlanId(tenant.planId)
    setBillingCycle(tenant.billingCycle || 'Monthly')
  }

  const handleSave = (e, scheduleAtRenewal = false) => {
    e?.preventDefault()
    if (!editingTenant || !nextPlanId) return
    assignTenantPlan(editingTenant.id, nextPlanId, { billingCycle, scheduleAtRenewal })
    setEditingTenant(null)
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
          <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Subscriptions</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Subscriptions</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage Owner subscriptions, plan renewals, and integration add-on requests
        </p>
      </div>

      {/* Tabs (Owner Subscriptions & Integration Add-on Requests) */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        {[
          { key: 'subscriptions', label: `Owner Subscriptions (${tenants.length})` },
          { key: 'integrations', label: `Integration Add-on Requests (${integrationRequests.length})` },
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

      {activeTab === 'subscriptions' ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                  <th className="py-3.5 px-5">Owner / Business</th>
                  <th className="py-3.5 px-5">Current Plan</th>
                  <th className="py-3.5 px-5">Subscription State</th>
                  <th className="py-3.5 px-5">Renewal</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tenants.map((t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {t.ownerName} · {t.ownerEmail}
                        </div>
                      </td>
                      <td className="py-4 px-5">
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex px-2.5 py-1 rounded-lg bg-lime-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold whitespace-nowrap">
                            {plan?.name || t.plan || 'Growth'} ({formatINR(plan?.monthlyPrice || 3999)}/mo · {t.billingCycle || 'Monthly'})
                          </span>
                          {t.scheduledPlanName && (
                            <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70 text-[11px] font-medium whitespace-nowrap">
                              Scheduled &rarr; {t.scheduledPlanName} on {t.scheduledDate || formatDate(t.renewalDate)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <AccountStateBadge status={t.status} />
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(t.renewalDate || t.trialEndsAt)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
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
                              label: 'Change Plan',
                              icon: <ArrowLeftRight className="w-4 h-4" />,
                              onClick: () => openChangeModal(t),
                            },
                            {
                              label: t.status === 'suspended' ? 'Activate' : 'Deactivate',
                              icon: <Power className="w-4 h-4" />,
                              danger: t.status !== 'suspended',
                              onClick: () => toggleTenantStatus(t.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                  <th className="py-3.5 px-5">Business &amp; Owner</th>
                  <th className="py-3.5 px-5">Requested Integration</th>
                  <th className="py-3.5 px-5">Notes</th>
                  <th className="py-3.5 px-5">Requested Date</th>
                  <th className="py-3.5 px-5">Status</th>
                  <th className="py-3.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {integrationRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      No integration add-on requests yet.
                    </td>
                  </tr>
                ) : (
                  integrationRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900">{req.businessName}</div>
                        <div className="text-slate-500">{req.ownerName} ({req.ownerEmail})</div>
                      </td>
                      <td className="py-4 px-5 font-semibold text-brand-700">
                        {req.integrationName}
                      </td>
                      <td className="py-4 px-5 text-slate-600 max-w-[220px] truncate">
                        {req.notes || '—'}
                      </td>
                      <td className="py-4 px-5 text-slate-500 whitespace-nowrap">
                        {formatDate(req.createdAt)}
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <Badge
                          tone={
                            req.status === 'approved'
                              ? 'emerald'
                              : req.status === 'rejected'
                              ? 'rose'
                              : 'amber'
                          }
                        >
                          {req.status}
                        </Badge>
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        {req.status === 'pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="primary"
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              onClick={() => resolveIntegrationRequest(req.id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XCircle className="w-3.5 h-3.5" />}
                              onClick={() => resolveIntegrationRequest(req.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-slate-400">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(editingTenant)}
        onClose={() => setEditingTenant(null)}
        title={editingTenant ? `Change Subscription — ${editingTenant.name}` : 'Change Subscription'}
        size="lg"
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2 w-full">
            <Button variant="secondary" onClick={() => setEditingTenant(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => handleSave(null, true)}
            >
              Schedule at Renewal
            </Button>
            <Button type="submit" form="change-plan-form">
              Apply Plan Change
            </Button>
          </div>
        }
      >
        <form id="change-plan-form" onSubmit={(e) => handleSave(e, false)} className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">Billing Cycle</div>
            <div className="flex flex-wrap items-center gap-5">
              {[
                { value: 'Monthly', label: 'Monthly' },
                { value: 'Annual', label: 'Annual (2 months free)' },
              ].map((opt) => (
                <label key={opt.value} className="inline-flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                  <input
                    type="radio"
                    name="billingCycle"
                    checked={billingCycle === opt.value}
                    onChange={() => setBillingCycle(opt.value)}
                    className="accent-brand-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {plans.filter((p) => p.status !== 'inactive').map((p, idx) => {
              const currentIdx = plans.findIndex((cp) => cp.id === editingTenant?.planId)
              const isCurrent = p.id === editingTenant?.planId
              const isSelected = p.id === nextPlanId
              const relation = isCurrent ? 'Current' : idx > currentIdx ? 'Upgrade' : 'Downgrade'
              const price = billingCycle === 'Annual' ? p.annualPrice : p.monthlyPrice
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setNextPlanId(p.id)}
                  className={cn(
                    'w-full text-left rounded-xl border p-3.5 transition-all flex items-center justify-between gap-3 cursor-pointer',
                    isSelected
                      ? 'border-brand-600 bg-brand-50/40 ring-1 ring-brand-500'
                      : 'border-slate-200 bg-white hover:border-brand-300'
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{p.name}</span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-semibold',
                          isCurrent
                            ? 'bg-emerald-50 text-emerald-700'
                            : relation === 'Upgrade'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-amber-50 text-amber-700'
                        )}
                      >
                        {relation}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Depts: <strong>{p.maxDepartments}</strong> · Agents: <strong>{p.maxAgents}</strong> · Queues:{' '}
                      <strong>{p.maxQueues}</strong> · Tickets/mo: <strong>{p.maxTicketsPerMonth?.toLocaleString()}</strong>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold text-slate-900">{formatINR(price)}</span>
                    <span className="text-xs text-slate-500">/{billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </form>
      </Modal>
    </div>
  )
}
