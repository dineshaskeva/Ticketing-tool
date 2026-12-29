import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Badge, Button, Modal, Select } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/cn'
import { formatDate, formatINR } from '@/utils/formatters'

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
  const resolveIntegrationRequest = usePlatformStore((s) => s.resolveIntegrationRequest)

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | integrations
  const [editingTenant, setEditingTenant] = useState(null)
  const [nextPlanId, setNextPlanId] = useState('')

  const openChangeModal = (tenant) => {
    setEditingTenant(tenant)
    setNextPlanId(tenant.planId)
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!editingTenant || !nextPlanId) return
    assignTenantPlan(editingTenant.id, nextPlanId)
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
                      <td className="py-4 px-5 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-lg bg-lime-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold">
                          {plan?.name || t.plan || 'Growth'} ({formatINR(plan?.monthlyPrice || 3999)}/mo · Monthly)
                        </span>
                      </td>
                      <td className="py-4 px-5 whitespace-nowrap">
                        <AccountStateBadge status={t.status} />
                      </td>
                      <td className="py-4 px-5 text-xs text-slate-600 whitespace-nowrap">
                        {formatDate(t.renewalDate || t.trialEndsAt)}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openChangeModal(t)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" /> Change Plan
                        </button>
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
        title="Change / Renew Subscription"
        description={editingTenant ? `Select a plan tier for ${editingTenant.name}.` : ''}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingTenant(null)}>
              Cancel
            </Button>
            <Button type="submit" form="change-plan-form">
              Save Plan
            </Button>
          </>
        }
      >
        <form id="change-plan-form" onSubmit={handleSave} className="space-y-4">
          <Select
            label="Subscription Plan"
            value={nextPlanId}
            onChange={(e) => setNextPlanId(e.target.value)}
            options={plans.map((p) => ({
              value: p.id,
              label: `${p.name} — ${formatINR(p.monthlyPrice)}/mo`,
            }))}
          />
        </form>
      </Modal>
    </div>
  )
}
