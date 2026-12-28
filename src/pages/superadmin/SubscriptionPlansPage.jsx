import { useState } from 'react'
import { CheckCircle2, Edit3, Eye, Power, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Input, Modal } from '@/components/ui'
import { DEFAULT_TICKETING_MODULES, usePlatformStore } from '@/store/platformStore'
import { formatINR } from '@/utils/formatters'

export default function SubscriptionPlansPage() {
  const plans = usePlatformStore((s) => s.plans)
  const tenants = usePlatformStore((s) => s.tenants)
  const updatePlan = usePlatformStore((s) => s.updatePlan)
  const togglePlanStatus = usePlatformStore((s) => s.togglePlanStatus)

  const [viewPlan, setViewPlan] = useState(null)
  const [editingPlan, setEditingPlan] = useState(null)
  const [toggleTarget, setToggleTarget] = useState(null)

  const [editForm, setEditForm] = useState({
    name: '',
    tagline: '',
    monthlyPrice: '',
    annualPrice: '',
    maxAgents: '',
    maxDepartments: '',
    maxQueues: '',
    maxTicketsPerMonth: '',
    maxMessagesPerMonth: '',
    enabledModules: [],
  })

  const openEdit = (plan) => {
    setEditingPlan(plan)
    setEditForm({
      name: plan.name,
      tagline: plan.tagline || '',
      monthlyPrice: String(plan.monthlyPrice || 0),
      annualPrice: String(plan.annualPrice || 0),
      maxAgents: String(plan.maxAgents || 0),
      maxDepartments: String(plan.maxDepartments || 0),
      maxQueues: String(plan.maxQueues || 0),
      maxTicketsPerMonth: String(plan.maxTicketsPerMonth || 0),
      maxMessagesPerMonth: String(plan.maxMessagesPerMonth || 0),
      enabledModules: plan.enabledModules || [],
    })
  }

  const toggleModule = (mod) => {
    setEditForm((prev) => ({
      ...prev,
      enabledModules: prev.enabledModules.includes(mod)
        ? prev.enabledModules.filter((m) => m !== mod)
        : [...prev.enabledModules, mod],
    }))
  }

  const handleSave = (e) => {
    e.preventDefault()
    if (!editingPlan) return
    updatePlan(editingPlan.id, {
      name: editForm.name.trim() || editingPlan.name,
      tagline: editForm.tagline.trim(),
      monthlyPrice: Number(editForm.monthlyPrice) || 0,
      annualPrice: Number(editForm.annualPrice) || 0,
      maxAgents: Number(editForm.maxAgents) || 1,
      maxDepartments: Number(editForm.maxDepartments) || 1,
      maxQueues: Number(editForm.maxQueues) || 1,
      maxTicketsPerMonth: Number(editForm.maxTicketsPerMonth) || 1,
      maxMessagesPerMonth: Number(editForm.maxMessagesPerMonth) || 1,
      enabledModules: editForm.enabledModules,
    })
    setEditingPlan(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Super Admin <span className="mx-1.5 text-slate-300">/</span> Billing &amp; Subscriptions{' '}
            <span className="mx-1.5 text-slate-300">/</span>{' '}
            <span className="text-slate-800 font-medium">Subscription Plans</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Subscription Plans</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage the 3 R&amp;D subscription tiers, quotas, feature entitlements, and plan status
          </p>
        </div>
        <Badge tone="emerald">3-Plan R&amp;D Model Enforced</Badge>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.slice(0, 3).map((plan) => {
          const tenantCount = tenants.filter((t) => t.planId === plan.id).length
          const isActive = plan.status !== 'inactive'
          const enabledSet = new Set(plan.enabledModules || [])

          return (
            <div
              key={plan.id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
                      <Badge tone={isActive ? 'emerald' : 'slate'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{plan.tagline}</p>
                  </div>
                  <span className="text-xs font-semibold text-brand-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/70">
                    {tenantCount} org(s)
                  </span>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between">
                  <div>
                    <span className="text-2xl font-bold text-slate-900">{formatINR(plan.monthlyPrice)}</span>
                    <span className="text-xs text-slate-500"> / mo</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    Annual: <strong className="text-slate-800">{formatINR(plan.annualPrice)}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                  <div>Max Agents: <strong>{plan.maxAgents}</strong></div>
                  <div>Max Depts: <strong>{plan.maxDepartments}</strong></div>
                  <div>Max Queues: <strong>{plan.maxQueues}</strong></div>
                  <div>Tickets/mo: <strong>{plan.maxTicketsPerMonth}</strong></div>
                  <div className="col-span-2">Messages/mo: <strong>{plan.maxMessagesPerMonth}</strong></div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Feature Entitlements ({enabledSet.size}/{DEFAULT_TICKETING_MODULES.length})
                  </div>
                  <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                    {DEFAULT_TICKETING_MODULES.slice(0, 6).map((mod) => {
                      const on = enabledSet.has(mod)
                      return (
                        <div key={mod} className="flex items-center gap-2 text-xs">
                          {on ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                          )}
                          <span className={on ? 'text-slate-800' : 'text-slate-400 line-through'}>
                            {mod}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  leftIcon={<Eye className="w-3.5 h-3.5" />}
                  onClick={() => setViewPlan(plan)}
                >
                  View
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                  onClick={() => openEdit(plan)}
                >
                  Edit
                </Button>
                <Button
                  variant={isActive ? 'danger' : 'primary'}
                  size="sm"
                  leftIcon={<Power className="w-3.5 h-3.5" />}
                  onClick={() => setToggleTarget(plan)}
                >
                  {isActive ? 'Deactivate' : 'Activate'}
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {/* View Plan Details Modal */}
      <Modal
        open={Boolean(viewPlan)}
        onClose={() => setViewPlan(null)}
        title={viewPlan ? `${viewPlan.name} Plan Details` : ''}
      >
        {viewPlan && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>Monthly Price: <strong>{formatINR(viewPlan.monthlyPrice)}</strong></div>
              <div>Annual Price: <strong>{formatINR(viewPlan.annualPrice)}</strong></div>
              <div>Max Agents: <strong>{viewPlan.maxAgents}</strong></div>
              <div>Max Departments: <strong>{viewPlan.maxDepartments}</strong></div>
              <div>Max Queues: <strong>{viewPlan.maxQueues}</strong></div>
              <div>Monthly Tickets: <strong>{viewPlan.maxTicketsPerMonth}</strong></div>
              <div>Monthly Messages: <strong>{viewPlan.maxMessagesPerMonth}</strong></div>
              <div>Status: <strong>{viewPlan.status === 'inactive' ? 'Inactive' : 'Active'}</strong></div>
            </div>
            <div>
              <div className="font-semibold text-slate-800 mb-2">All Enabled Modules</div>
              <div className="flex flex-wrap gap-1.5">
                {(viewPlan.enabledModules || []).map((m) => (
                  <Badge key={m} tone="emerald">{m}</Badge>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Plan Modal */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={editingPlan ? `Edit ${editingPlan.name} Plan` : ''}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Plan Name"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              required
            />
            <Input
              label="Tagline"
              value={editForm.tagline}
              onChange={(e) => setEditForm({ ...editForm, tagline: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Monthly (INR)"
              type="number"
              value={editForm.monthlyPrice}
              onChange={(e) => setEditForm({ ...editForm, monthlyPrice: e.target.value })}
              required
            />
            <Input
              label="Annual (INR)"
              type="number"
              value={editForm.annualPrice}
              onChange={(e) => setEditForm({ ...editForm, annualPrice: e.target.value })}
              required
            />
            <Input
              label="Max Agents"
              type="number"
              value={editForm.maxAgents}
              onChange={(e) => setEditForm({ ...editForm, maxAgents: e.target.value })}
              required
            />
            <Input
              label="Max Depts"
              type="number"
              value={editForm.maxDepartments}
              onChange={(e) => setEditForm({ ...editForm, maxDepartments: e.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Max Queues"
              type="number"
              value={editForm.maxQueues}
              onChange={(e) => setEditForm({ ...editForm, maxQueues: e.target.value })}
              required
            />
            <Input
              label="Tickets / Month"
              type="number"
              value={editForm.maxTicketsPerMonth}
              onChange={(e) => setEditForm({ ...editForm, maxTicketsPerMonth: e.target.value })}
              required
            />
            <Input
              label="Messages / Month"
              type="number"
              value={editForm.maxMessagesPerMonth}
              onChange={(e) => setEditForm({ ...editForm, maxMessagesPerMonth: e.target.value })}
              required
            />
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-700 mb-2">Feature Entitlements</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
              {DEFAULT_TICKETING_MODULES.map((mod) => (
                <label key={mod} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.enabledModules.includes(mod)}
                    onChange={() => toggleModule(mod)}
                    className="rounded border-slate-300 text-brand-600"
                  />
                  <span>{mod}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setEditingPlan(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Plan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Activate / Deactivate Confirmation */}
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) togglePlanStatus(toggleTarget.id)
          setToggleTarget(null)
        }}
        title={
          toggleTarget?.status === 'inactive'
            ? `Activate ${toggleTarget?.name} Plan?`
            : `Deactivate ${toggleTarget?.name} Plan?`
        }
        description="This controls whether new organizations can select this subscription tier."
        confirmLabel={toggleTarget?.status === 'inactive' ? 'Activate' : 'Deactivate'}
        variant={toggleTarget?.status === 'inactive' ? 'primary' : 'danger'}
      />
    </div>
  )
}
