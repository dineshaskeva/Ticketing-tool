import { useState } from 'react'
import { CheckCircle2, ChevronDown, ChevronUp, Edit3, Plus, Power, Tag, Trash2, Users } from 'lucide-react'
import { Badge, Button, ConfirmDialog } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addPlan, deletePlan, togglePlanStatus, updatePlan } from '@/redux/slices/platformSlice'
import { getPlanSavePercent } from '@/utils/entities/planUtils'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { getModuleGroups } from '@/utils/entities/subscriptionUtils'
import { formatINR } from '@/utils/helpers/formatters'
import { PlanEditorModal } from '@/components/modals/subscriptionmanagement/PlanEditorModal'

const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()
const MODULE_GROUPS = getModuleGroups()

export default function SubscriptionPlansPage() {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const tenants = useSelector((s) => s.platform.tenants)

  // `key` changes on every open, so the form always starts fresh
  const [editor, setEditor] = useState({ open: false, plan: null, key: 0 })
  const [toggleTarget, setToggleTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [expandedPlanIds, setExpandedPlanIds] = useState({})

  const openEditor = (plan = null) => setEditor((prev) => ({ open: true, plan, key: prev.key + 1 }))
  const closeEditor = () => setEditor((prev) => ({ ...prev, open: false }))

  const toggleFeatures = (planId) =>
    setExpandedPlanIds((prev) => ({ ...prev, [planId]: !prev[planId] }))

  const handleSave = (payload) => {
    dispatch(editor.plan ? updatePlan(editor.plan.id, payload) : addPlan(payload))
    closeEditor()
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <div className="text-small text-muted mb-1">
            Super Admin <span className="text-pale dot-separator">/</span> Plans &amp; Billing{' '}
            <span className="text-pale dot-separator">/</span>{' '}
            <span className="medium text-title">Plans &amp; Pricing</span>
          </div>
          <h1 className="page-title">Plans &amp; Pricing</h1>
          <p className="text-body text-muted mt-0-5">
            Manage subscription tiers, quotas, feature entitlements, and plan status
          </p>
        </div>
        <Button
          variant="primary"
          leftIcon={<Plus className="icon-md" />}
          onClick={() => openEditor()}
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
          const enabledModules = DEFAULT_TICKETING_MODULES.filter((mod) => enabledSet.has(mod))
          const savePercent = getPlanSavePercent(plan)
          const isExpanded = Boolean(expandedPlanIds[plan.id])

          return (
            <div
              key={plan.id}
              className="gap-5 rounded-4-border-80 between p-6-bg-surface-shadow stack-column subscription-plans-card"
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
                  <span className="inline-row gap-1-5 text-small nowrap text-semibold bg-success-50 text-primary-dark subscription-plans-owner-count-label">
                    <Users className="icon-xs keep-size" />
                    {ownerCount} {ownerCount === 1 ? 'Owner' : 'Owners'}
                  </span>
                </div>

                <div className="between pt-3-border-top-light row wrap gap-2 subscription-plans-mo-bar">
                  <div>
                    <span className="page-title-wide">{formatINR(plan.monthlyPrice)}</span>
                    <span className="text-small text-muted"> / mo</span>
                  </div>
                  <div className="inline-row gap-2 wrap">
                    <span className="text-small text-muted">
                      Annual: <strong className="text-title">{formatINR(plan.annualPrice)}</strong>
                    </span>
                    {savePercent > 0 && (
                      <span className="inline-row gap-1 text-tiny bold subscription-plans-save-tag">
                        <Tag className="icon-xs keep-size" />
                        Save {savePercent}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-small p-3-bg-surface-muted rounded-3 subscription-plans-max-agents-panel">
                  <div className="subscription-plans-limits-col">
                    <div>Max Agents: <strong>{plan.maxAgents}</strong></div>
                    <div>Max Queues: <strong>{plan.maxQueues}</strong></div>
                    <div>Messages/mo: <strong>{Number(plan.maxMessagesPerMonth || 0).toLocaleString('en-IN')}</strong></div>
                  </div>
                  <div className="subscription-plans-limits-divider" aria-hidden="true" />
                  <div className="subscription-plans-limits-col">
                    <div>Max Depts: <strong>{plan.maxDepartments}</strong></div>
                    <div>Tickets/mo: <strong>{Number(plan.maxTicketsPerMonth || 0).toLocaleString('en-IN')}</strong></div>
                  </div>
                </div>

                <div className="stack-sm-tight">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleFeatures(plan.id)}
                    className="subscription-plans-features-toggle"
                  >
                    <span>View All Features ({enabledModules.length})</span>
                    {isExpanded ? (
                      <ChevronUp className="icon-sm keep-size" />
                    ) : (
                      <ChevronDown className="icon-sm keep-size" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="subscription-plans-features-drawer">
                      {enabledModules.length === 0 ? (
                        <p className="text-small text-muted">No modules enabled for this plan.</p>
                      ) : (
                        <div className="stack-sm">
                          {MODULE_GROUPS.map((group) => {
                            const groupItems = group.items.filter((mod) => enabledSet.has(mod))
                            if (groupItems.length === 0) return null
                            return (
                              <div key={group.title} className="stack-tight">
                                <div className="text-tiny-faint text-semibold caps">{group.title}</div>
                                {groupItems.map((mod) => (
                                  <div key={mod} className="row text-small gap-2">
                                    <CheckCircle2 className="icon-sm text-success-600 keep-size" />
                                    <span className="text-title">{mod}</span>
                                  </div>
                                ))}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="row pt-3-border-top-light gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="fill-space"
                  leftIcon={<Edit3 className="icon-sm" />}
                  onClick={() => openEditor(plan)}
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

      <PlanEditorModal
        key={editor.key}
        open={editor.open}
        plan={editor.plan}
        plans={plans}
        onClose={closeEditor}
        onSave={handleSave}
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
