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
    <div className="stack-xl">
      <div className="page-header">
        <div>
          <div className="stat-label">
            Super Admin <span className="dot-separator">/</span> Billing &amp; Subscriptions{' '}
            <span className="dot-separator">/</span>{' '}
            <span className="text-medium-weight-title">Subscription Plans</span>
          </div>
          <h1 className="page-title">Subscription Plans</h1>
          <p className="page-subtitle">
            Manage the 3 R&amp;D subscription tiers, quotas, feature entitlements, and plan status
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="icon-md" />}
          onClick={openAdd}
        >
          Add Plan Tree
        </Button>
      </div>

      {/* Plan Cards */}
      <div className="subscription-plans-grid">
        {plans.map((plan) => {
          const ownerCount = tenants.filter((t) => t.planId === plan.id).length
          const isActive = plan.status !== 'inactive'
          const enabledSet = new Set(plan.enabledModules || [])

          return (
            <div
              key={plan.id}
              className="subscription-plans-tagline-card"
            >
              <div className="stack-md">
                <div className="bar-top-wide">
                  <div>
                    <div className="row">
                      <h2 className="section-title-large">{plan.name}</h2>
                      <Badge tone={isActive ? 'emerald' : 'slate'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-small-muted-spaced">{plan.tagline}</p>
                  </div>
                  <span className="subscription-plans-owner-count-label">
                    {ownerCount} {ownerCount === 1 ? 'Owner' : 'Owners'}
                  </span>
                </div>

                <div className="subscription-plans-mo-bar">
                  <div>
                    <span className="page-title-wide">{formatINR(plan.monthlyPrice)}</span>
                    <span className="text-small-muted"> / mo</span>
                  </div>
                  <div className="text-small-muted">
                    Annual: <strong className="text-title">{formatINR(plan.annualPrice)}</strong>
                  </div>
                </div>

                <div className="subscription-plans-max-agents-panel">
                  <div>Max Agents: <strong>{plan.maxAgents}</strong></div>
                  <div>Max Depts: <strong>{plan.maxDepartments}</strong></div>
                  <div>Max Queues: <strong>{plan.maxQueues}</strong></div>
                  <div>Tickets/mo: <strong>{plan.maxTicketsPerMonth}</strong></div>
                  <div className="span-two">Messages/mo: <strong>{plan.maxMessagesPerMonth}</strong></div>
                </div>

                <div className="field-stack">
                  <div className="subscription-plans-feature-entitlements-text">
                    Feature Entitlements ({enabledSet.size}/{DEFAULT_TICKETING_MODULES.length})
                  </div>
                  <div className="subscription-plans-stack">
                    {DEFAULT_TICKETING_MODULES.slice(0, 6).map((mod) => {
                      const on = enabledSet.has(mod)
                      return (
                        <div key={mod} className="row-small-text">
                          {on ? (
                            <CheckCircle2 className="subscription-plans-check-circle2-icon" />
                          ) : (
                            <XCircle className="subscription-plans-xcircle-icon" />
                          )}
                          <span className={on ? 'text-title' : 'subscription-plans-mod-label-not-state'}>
                            {mod}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="subscription-plans-edit-row">
                <Button
                  variant="secondary"
                  size="sm"
                  className="fill-space"
                  leftIcon={<Edit3 className="icon-sm" />}
                  onClick={() => openEdit(plan)}
                >
                  Edit
                </Button>
                <Button
                  variant={isActive ? 'danger' : 'primary'}
                  size="sm"
                  className="fill-space"
                  leftIcon={<Power className="icon-sm" />}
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
                    className="subscription-plans-delete-target-button"
                  >
                    <Trash2 className="icon-sm" />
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
        <form onSubmit={handleSave} className="stack-md">
          <div className="subscription-plans-row">
            {editTabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setEditTab(t.key)}
                className={cn(
                  'subscription-plans-edit-tab-button',
                  editTab === t.key
                    ? 'tab-current'
                    : 'tab-idle-strong'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {editTab === 'basics' && (
            <div className="subscription-plans-stack-2">
              <div className="form-grid-wide">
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
              <div className="form-grid-wide">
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
            <div className="subscription-plans-grid-2">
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
            <div className="stack-sm">
              <div className="subscription-plans-enable-actions">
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

              <div className="subscription-plans-stack-3">
                {MODULE_GROUPS.map((group) => (
                  <div
                    key={group.title}
                    className="subscription-plans-title-panel"
                  >
                    <div className="subscription-plans-title-text">
                      {group.title}
                    </div>
                    <div className="subscription-plans-grid-3">
                      {group.items.map((mod) => {
                        const checked = editForm.enabledModules.includes(mod)
                        return (
                          <button
                            key={mod}
                            type="button"
                            onClick={() => toggleModule(mod)}
                            className="subscription-plans-toggle-module-button"
                          >
                            <span
                              className={cn(
                                'subscription-plans-label',
                                checked
                                  ? 'fill-primary-outlined'
                                  : 'subscription-plans-label-not-checked'
                              )}
                            >
                              {checked && <Check className="subscription-plans-check-icon" />}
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
            <div className="subscription-plans-platform-integrations-panel">
              <div className="subscription-plans-title-text">
                PLATFORM INTEGRATIONS
              </div>
              <div className="subscription-plans-grid-3">
                {integrationNames.map((intName) => {
                  const checked = editForm.enabledIntegrations.includes(intName)
                  return (
                    <button
                      key={intName}
                      type="button"
                      onClick={() => toggleIntegration(intName)}
                      className="subscription-plans-toggle-module-button"
                    >
                      <span
                        className={cn(
                          'subscription-plans-label',
                          checked
                            ? 'fill-primary-outlined'
                            : 'subscription-plans-label-not-checked'
                        )}
                      >
                        {checked && <Check className="subscription-plans-check-icon" />}
                      </span>
                      <span>{intName}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="form-actions-divided">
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
