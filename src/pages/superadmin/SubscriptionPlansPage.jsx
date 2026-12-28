import { useState } from 'react'
import { CheckCircle2, Edit3, GitBranch, Power, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Input, Modal } from '@/components/ui'
import { DEFAULT_INTEGRATIONS, DEFAULT_TICKETING_MODULES, usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/cn'
import { formatINR } from '@/utils/formatters'

const EDIT_TABS = [
  { key: 'basics', label: 'Basics & Pricing' },
  { key: 'limits', label: 'Limits' },
  { key: 'modules', label: 'Modules' },
  { key: 'integrations', label: 'Integrations' },
]

export default function SubscriptionPlansPage() {
  const plans = usePlatformStore((s) => s.plans)
  const tenants = usePlatformStore((s) => s.tenants)
  const updatePlan = usePlatformStore((s) => s.updatePlan)
  const togglePlanStatus = usePlatformStore((s) => s.togglePlanStatus)

  const [planTreeOpen, setPlanTreeOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [editTab, setEditTab] = useState('basics')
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
    enabledIntegrations: [],
  })

  const integrationNames = DEFAULT_INTEGRATIONS.map((i) => i.name)

  const openEdit = (plan) => {
    setEditingPlan(plan)
    setEditTab('basics')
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
      enabledIntegrations:
        Array.isArray(plan.enabledIntegrations)
          ? plan.enabledIntegrations
          : plan.id === 'plan-enterprise'
          ? integrationNames
          : plan.id === 'plan-growth'
          ? ['Gmail', 'WhatsApp Business API', 'Website Lead Form', 'CSV / Excel Import', 'Razorpay']
          : ['CSV / Excel Import', 'Razorpay'],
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

  const toggleIntegration = (name) => {
    setEditForm((prev) => ({
      ...prev,
      enabledIntegrations: prev.enabledIntegrations.includes(name)
        ? prev.enabledIntegrations.filter((m) => m !== name)
        : [...prev.enabledIntegrations, name],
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
      enabledIntegrations: editForm.enabledIntegrations,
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
        <Button
          variant="secondary"
          leftIcon={<GitBranch className="w-4 h-4" />}
          onClick={() => setPlanTreeOpen(true)}
        >
          Plan Tree
        </Button>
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
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                  onClick={() => openEdit(plan)}
                >
                  Edit
                </Button>
                <Button
                  variant={isActive ? 'danger' : 'primary'}
                  size="sm"
                  className="flex-1"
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

      {/* Plan Tree Modal */}
      <Modal
        open={planTreeOpen}
        onClose={() => setPlanTreeOpen(false)}
        title="Subscription Plan Tree"
        description="Tier-wise hierarchy of pricing, quotas, modules, and integrations across all 3 plans."
        size="xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.slice(0, 3).map((plan, idx) => {
            const ints =
              Array.isArray(plan.enabledIntegrations)
                ? plan.enabledIntegrations
                : plan.id === 'plan-enterprise'
                ? integrationNames
                : plan.id === 'plan-growth'
                ? ['Gmail', 'WhatsApp Business API', 'Website Lead Form', 'CSV / Excel Import', 'Razorpay']
                : ['CSV / Excel Import', 'Razorpay']

            return (
              <div key={plan.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-brand-700">
                      Tier {idx + 1}
                    </div>
                    <div className="text-base font-bold text-slate-900">{plan.name}</div>
                  </div>
                  <Badge tone={plan.status === 'inactive' ? 'slate' : 'emerald'}>
                    {formatINR(plan.monthlyPrice)}/mo
                  </Badge>
                </div>

                <div className="text-xs space-y-1 bg-white rounded-lg p-2.5 border border-slate-200">
                  <div>Agents: <strong>{plan.maxAgents}</strong> · Depts: <strong>{plan.maxDepartments}</strong></div>
                  <div>Queues: <strong>{plan.maxQueues}</strong> · Tickets: <strong>{plan.maxTicketsPerMonth}/mo</strong></div>
                  <div>Messages: <strong>{plan.maxMessagesPerMonth}/mo</strong></div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-700 mb-1">
                    Modules ({(plan.enabledModules || []).length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(plan.enabledModules || []).map((m) => (
                      <span key={m} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-medium">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-700 mb-1">
                    Integrations ({ints.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {ints.map((intName) => (
                      <span key={intName} className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/70 text-[10px] font-medium">
                        {intName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Modal>

      {/* Edit Plan Modal (4 Tabs: Basics & Pricing, Limits, Modules, Integrations) */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => setEditingPlan(null)}
        title={editingPlan ? `Edit ${editingPlan.name} Plan` : ''}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
            {EDIT_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setEditTab(t.key)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer',
                  editTab === t.key
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {editTab === 'basics' && (
            <div className="space-y-3">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Monthly Price (INR)"
                  type="number"
                  value={editForm.monthlyPrice}
                  onChange={(e) => setEditForm({ ...editForm, monthlyPrice: e.target.value })}
                  required
                />
                <Input
                  label="Annual Price (INR)"
                  type="number"
                  value={editForm.annualPrice}
                  onChange={(e) => setEditForm({ ...editForm, annualPrice: e.target.value })}
                  required
                />
              </div>
            </div>
          )}

          {editTab === 'limits' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Max Agents"
                type="number"
                value={editForm.maxAgents}
                onChange={(e) => setEditForm({ ...editForm, maxAgents: e.target.value })}
                required
              />
              <Input
                label="Max Departments"
                type="number"
                value={editForm.maxDepartments}
                onChange={(e) => setEditForm({ ...editForm, maxDepartments: e.target.value })}
                required
              />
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
          )}

          {editTab === 'modules' && (
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Feature Entitlements ({editForm.enabledModules.length}/{DEFAULT_TICKETING_MODULES.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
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
          )}

          {editTab === 'integrations' && (
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Plan Integrations ({editForm.enabledIntegrations.length}/{integrationNames.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto p-3 rounded-xl border border-slate-200 bg-slate-50">
                {integrationNames.map((intName) => (
                  <label key={intName} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editForm.enabledIntegrations.includes(intName)}
                      onChange={() => toggleIntegration(intName)}
                      className="rounded border-slate-300 text-brand-600"
                    />
                    <span>{intName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setEditingPlan(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Plan Changes
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) togglePlanStatus(toggleTarget.id)
          setToggleTarget(null)
        }}
        title={
          toggleTarget?.status === 'inactive'
            ? `Activate ${toggleTarget?.name}?`
            : `Deactivate ${toggleTarget?.name}?`
        }
        description="Plan status controls whether new tenants can select or renew this tier."
        confirmLabel={toggleTarget?.status === 'inactive' ? 'Activate' : 'Deactivate'}
        variant={toggleTarget?.status === 'inactive' ? 'primary' : 'danger'}
      />
    </div>
  )
}
