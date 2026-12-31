import { useState } from 'react'
import { CheckCircle2, Edit3, Plus, Power, Trash2, XCircle } from 'lucide-react'
import { Badge, Button, ConfirmDialog } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addPlan, deletePlan, togglePlanStatus, updatePlan } from '@/redux/slices/platformSlice'
import { getDefaultIntegrations, getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { formatINR } from '@/utils/helpers/formatters'
import { getCoreModules } from '@/utils/entities/subscriptionUtils'
import { PlanEditorModal } from '@/components/modals/subscriptionmanagement/PlanEditorModal'

const DEFAULT_INTEGRATIONS = getDefaultIntegrations()
const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()

const CORE_MODULES = getCoreModules()

export default function SubscriptionPlansPage() {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const tenants = useSelector((s) => s.platform.tenants)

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
      dispatch(addPlan(payload))
    } else {
      dispatch(updatePlan(editingPlan.id, payload))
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
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Subscription Plans</span>
          </div>
          <h1 className="page-title">Subscription Plans</h1>
          <p className="text-body text-muted mt-0-5">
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
      <div className="grid-1 gap-5 subscription-plans-grid">
        {plans.map((plan) => {
          const ownerCount = tenants.filter((t) => t.planId === plan.id).length
          const isActive = plan.status !== 'inactive'
          const enabledSet = new Set(plan.enabledModules || [])

          return (
            <div
              key={plan.id}
              className="gap-5 rounded-4-border-80 between p-6-bg-surface-shadow stack-column"
            >
              <div className="stack-md">
                <div className="row-top between gap-3">
                  <div>
                    <div className="row gap-2">
                      <h2 className="text-xl bold text-strong-2">{plan.name}</h2>
                      <Badge tone={isActive ? 'emerald' : 'slate'}>
                        {isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-small text-muted mt-0-5">{plan.tagline}</p>
                  </div>
                  <span className="text-small nowrap text-semibold bg-success-50 text-primary-dark subscription-plans-owner-count-label">
                    {ownerCount} {ownerCount === 1 ? 'Owner' : 'Owners'}
                  </span>
                </div>

                <div className="between pt-2-border-top-light flex subscription-plans-mo-bar">
                  <div>
                    <span className="page-title-wide">{formatINR(plan.monthlyPrice)}</span>
                    <span className="text-small text-muted"> / mo</span>
                  </div>
                  <div className="text-small text-muted">
                    Annual: <strong className="text-title">{formatINR(plan.annualPrice)}</strong>
                  </div>
                </div>

                <div className="text-small half-grid-tight p-3-bg-surface-muted rounded-3 subscription-plans-max-agents-panel">
                  <div>Max Agents: <strong>{plan.maxAgents}</strong></div>
                  <div>Max Depts: <strong>{plan.maxDepartments}</strong></div>
                  <div>Max Queues: <strong>{plan.maxQueues}</strong></div>
                  <div>Tickets/mo: <strong>{plan.maxTicketsPerMonth}</strong></div>
                  <div className="span-two">Messages/mo: <strong>{plan.maxMessagesPerMonth}</strong></div>
                </div>

                <div className="field-stack">
                  <div className="text-tiny-faint text-semibold caps">
                    Feature Entitlements ({enabledSet.size}/{DEFAULT_TICKETING_MODULES.length})
                  </div>
                  <div className="stack-tight overflow-y-auto subscription-plans-stack">
                    {DEFAULT_TICKETING_MODULES.slice(0, 6).map((mod) => {
                      const on = enabledSet.has(mod)
                      return (
                        <div key={mod} className="row text-small gap-2">
                          {on ? (
                            <CheckCircle2 className="icon-sm text-success-600 keep-size" />
                          ) : (
                            <XCircle className="icon-sm keep-size text-pale" />
                          )}
                          <span className={on ? 'text-title' : 'text-faint subscription-plans-mod-label-not-state'}>
                            {mod}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="row pt-3-border-top-light gap-2">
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
                  <Button
                    variant="plain"
                    title="Delete inactive plan"
                    aria-label={`Delete ${plan.name}`}
                    onClick={() => setDeleteTarget(plan)}
                    className="row size-8 bg-danger-50 clickable keep-size subscription-plans-delete-target-button"
                  >
                    <Trash2 className="icon-sm" />
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Configure / Add Plan Modal (Reference UI style: 4 underline tabs + grouped module cards) */}
      <PlanEditorModal
        isAddMode={isAddMode}
        setIsAddMode={setIsAddMode}
        editingPlan={editingPlan}
        setEditingPlan={setEditingPlan}
        editTab={editTab}
        setEditTab={setEditTab}
        editForm={editForm}
        setEditForm={setEditForm}
        integrationNames={integrationNames}
        toggleModule={toggleModule}
        toggleIntegration={toggleIntegration}
        handleSave={handleSave}
        editTabs={editTabs}
      />

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) dispatch(togglePlanStatus(toggleTarget.id))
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
          if (deleteTarget) dispatch(deletePlan(deleteTarget.id))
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
