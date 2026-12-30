import { useState } from 'react'
import { Check, CheckCircle2, Edit3, Plus, Power, Trash2, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog, Input, Modal } from '@/components/ui'
import { DEFAULT_INTEGRATIONS, DEFAULT_TICKETING_MODULES, usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/helpers/cn'
import { formatINR } from '@/utils/helpers/formatters'

const MODULE_GROUPS = [
  {
    title: 'TICKET OPERATIONS',
    items: [
      'Ticket Queue & Triage',
      'Kanban Board',
      'SLA Escalations & Alerts',
      'Manager L2-to-L1 Escalation Approvals',
      'Business Hours & Holidays',
    ],
  },
  {
    title: 'SELF-SERVICE & COMMUNICATION',
    items: [
      'Customer Portal',
      'Knowledge Base & FAQs',
      'Canned Replies & Macros',
      'Email & WhatsApp Routing',
      'CSAT & Feedback',
    ],
  },
  {
    title: 'ANALYTICS & GOVERNANCE',
    items: [
      'Reports & SLA Analytics',
      'Audit Logs',
      'Custom Roles & Permissions',
      'White-Label Branding',
    ],
  },
]

const CORE_MODULES = [
  'Ticket Queue & Triage',
  'Customer Portal',
  'Knowledge Base & FAQs',
  'Canned Replies & Macros',
  'Audit Logs',
]

export default function SubscriptionPlansPage() {
  const plans = usePlatformStore((s) => s.plans)
  const tenants = usePlatformStore((s) => s.tenants)
  const addPlan = usePlatformStore((s) => s.addPlan)
  const updatePlan = usePlatformStore((s) => s.updatePlan)
  const togglePlanStatus = usePlatformStore((s) => s.togglePlanStatus)
  const deletePlan = usePlatformStore((s) => s.deletePlan)

  const [isAddMode, setIsAddMode] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [editTab, setEditTab] = useState('basics')
  const [toggleTarget, setToggleTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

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

  const integrationNames = DEFAULT_INTEGRATIONS.filter(
    (i) => i.category === 'communication'
  ).map((i) => i.name)

  const openAdd = () => {
    setIsAddMode(true)
    setEditingPlan({ id: 'new', name: 'New Plan' })
    setEditTab('basics')
    setEditForm({
      name: '',
      tagline: '',
      monthlyPrice: '0',
      annualPrice: '0',
      maxAgents: '10',
      maxDepartments: '3',
      maxQueues: '3',
      maxTicketsPerMonth: '500',
      maxMessagesPerMonth: '2000',
      enabledModules: [...CORE_MODULES],
      enabledIntegrations: ['Razorpay'],
    })
  }

  const openEdit = (plan) => {
    setIsAddMode(false)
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
          ? ['Gmail', 'WhatsApp Business API', 'Website Lead Form', 'Razorpay']
          : ['Razorpay'],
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
    const payload = {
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
    }
    if (isAddMode) {
      addPlan(payload)
    } else {
      updatePlan(editingPlan.id, payload)
    }
    setEditingPlan(null)
    setIsAddMode(false)
  }

  const editTabs = [
    { key: 'basics', label: '1. Basics & Pricing' },
    { key: 'limits', label: '2. Limits (5)' },
    { key: 'modules', label: `3. Modules (${editForm.enabledModules.length}/${DEFAULT_TICKETING_MODULES.length})` },
    { key: 'integrations', label: `4. Integrations (${editForm.enabledIntegrations.length}/${integrationNames.length})` },
  ]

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
          variant="primary"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={openAdd}
        >
          Add Plan Tree
        </Button>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {plans.map((plan) => {
          const ownerCount = tenants.filter((t) => t.planId === plan.id).length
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
                  <span className="text-xs font-semibold text-brand-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200/70 whitespace-nowrap">
                    {ownerCount} {ownerCount === 1 ? 'Owner' : 'Owners'}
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
                {!isActive && (
                  <button
                    type="button"
                    title="Delete inactive plan"
                    aria-label={`Delete ${plan.name}`}
                    onClick={() => setDeleteTarget(plan)}
                    className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Configure / Add Plan Modal (Reference UI style: 4 underline tabs + grouped module cards) */}
      <Modal
        open={Boolean(editingPlan)}
        onClose={() => {
          setEditingPlan(null)
          setIsAddMode(false)
        }}
        title={
          isAddMode
            ? 'Add Plan Tree'
            : editingPlan
            ? `Configure ${editingPlan.name} Plan`
            : ''
        }
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex flex-wrap items-center gap-6 border-b border-slate-200">
            {editTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setEditTab(t.key)}
                className={cn(
                  'pb-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap',
                  editTab === t.key
                    ? 'border-brand-600 text-brand-700'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {editTab === 'basics' && (
            <div className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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
            <div className="space-y-3">
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setEditForm((prev) => ({
                      ...prev,
                      enabledModules: [...DEFAULT_TICKETING_MODULES],
                    }))
                  }
                >
                  Enable All
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setEditForm((prev) => ({
                      ...prev,
                      enabledModules: [...CORE_MODULES],
                    }))
                  }
                >
                  Core Only
                </Button>
              </div>

              <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
                {MODULE_GROUPS.map((group) => (
                  <div
                    key={group.title}
                    className="rounded-xl border border-brand-200/70 bg-brand-50/35 p-4 space-y-2.5"
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      {group.title}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {group.items.map((mod) => {
                        const checked = editForm.enabledModules.includes(mod)
                        return (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => toggleModule(mod)}
                            className="flex items-center gap-2.5 text-left text-xs font-medium text-slate-800 cursor-pointer"
                          >
                            <span
                              className={cn(
                                'w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors',
                                checked
                                  ? 'bg-brand-600 border-brand-600 text-white'
                                  : 'bg-white border-slate-300'
                              )}
                            >
                              {checked && <Check className="w-3 h-3 stroke-[3]" />}
                            </span>
                            <span>{mod}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {editTab === 'integrations' && (
            <div className="rounded-xl border border-brand-200/70 bg-brand-50/35 p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                PLATFORM INTEGRATIONS
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {integrationNames.map((intName) => {
                  const checked = editForm.enabledIntegrations.includes(intName)
                  return (
                    <button
                      key={intName}
                      type="button"
                      onClick={() => toggleIntegration(intName)}
                      className="flex items-center gap-2.5 text-left text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      <span
                        className={cn(
                          'w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors',
                          checked
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'bg-white border-slate-300'
                        )}
                      >
                        {checked && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span>{intName}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deletePlan(deleteTarget.id)
          setDeleteTarget(null)
        }}
        title={`Delete ${deleteTarget?.name}?`}
        description="This permanently removes the inactive subscription plan tier."
        confirmLabel="Delete Plan"
        variant="danger"
      />
    </div>
  )
}
