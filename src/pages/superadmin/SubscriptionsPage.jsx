import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock } from 'lucide-react'
import { Button, Modal, Select } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { formatINR } from '@/utils/formatters'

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
  const assignTenantPlan = usePlatformStore((s) => s.assignTenantPlan)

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
          Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Subscriptions</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tenant Subscriptions</h1>
        <p className="text-sm text-slate-500 mt-0.5">Active plans, trials, and renewals</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="askeva-table-head text-xs font-semibold text-slate-700 border-b border-slate-200">
                <th className="py-3.5 px-5">Tenant Business</th>
                <th className="py-3.5 px-5">Current Plan</th>
                <th className="py-3.5 px-5">Account State</th>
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
                      <div className="text-xs text-slate-500 mt-0.5">{t.ownerEmail}</div>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="inline-flex px-2.5 py-1 rounded-lg bg-lime-50 text-emerald-700 border border-emerald-200/70 text-xs font-semibold">
                        {plan?.name || 'Growth'} ({formatINR(plan?.monthlyPrice || 3999)}/mo)
                      </span>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <AccountStateBadge status={t.status} />
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openChangeModal(t)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" /> Change / Renew Plan
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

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
