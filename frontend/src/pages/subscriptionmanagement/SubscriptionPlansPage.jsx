import { useState } from 'react'
import { Edit3, Plus, Power, Trash2, Users } from 'lucide-react'
import { Badge, Button, ConfirmDialog, PlanCard } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { addPlan, deletePlan, togglePlanStatus, updatePlan } from '@/redux/slices/platformSlice'
import { getTrialStatus } from '@/services/tenantService'
import { PlanEditorModal } from '@/components/modals/subscriptionmanagement/PlanEditorModal'
import { PlanFeaturesModal } from '@/components/modals/subscriptionmanagement/PlanFeaturesModal'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export default function SubscriptionPlansPage() {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const tenants = useSelector((s) => s.platform.tenants)

  // `key` changes on every open, so the form always starts fresh
  const [editor, setEditor] = useState({ open: false, plan: null, key: 0 })
  const [toggleTarget, setToggleTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [features, setFeatures] = useState({ open: false, planId: null })

  const openEditor = (plan = null) => setEditor((prev) => ({ open: true, plan, key: prev.key + 1 }))
  const closeEditor = () => setEditor((prev) => ({ ...prev, open: false }))

  const closeFeatures = () => setFeatures((prev) => ({ ...prev, open: false }))
  const featuresPlan = plans.find((p) => p.id === features.planId)

  const handleSave = (payload) => {
    dispatch(editor.plan ? updatePlan(editor.plan.id, payload) : addPlan(payload))
    closeEditor()
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header">
        <div>
          <h1 className="page-title">Plans &amp; Pricing</h1>
          <p className="text-body text-muted mt-0-5">
            Click a plan to see all its features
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
      <div className="plan-grid">
        {plans.map((plan) => {
          // A trial borrows the plan's limits, but that business is not an owner of the plan yet
          const planTenants = tenants.filter((t) => t.planId === plan.id)
          const trialCount = planTenants.filter((t) => getTrialStatus(t).isTrial).length
          const isActive = plan.status !== 'inactive'

          return (
            <PlanCard
              key={plan.id}
              plan={plan}
              badge={<Badge tone={isActive ? 'emerald' : 'slate'} dot>{isActive ? 'Active' : 'Inactive'}</Badge>}
              onOpen={() => setFeatures({ open: true, planId: plan.id })}
              actions={
                <>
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
                    variant={isActive ? 'danger-outline' : 'primary'}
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
                </>
              }
            >
              <div className="row gap-2 text-small text-muted">
                <Users className="icon-sm" aria-hidden="true" />
                {plural(planTenants.length - trialCount, 'owner')}
                {trialCount > 0 && ` · ${trialCount} on trial`}
              </div>
            </PlanCard>
          )
        })}
      </div>

      <PlanFeaturesModal
        plan={featuresPlan}
        open={features.open}
        onClose={closeFeatures}
        onEdit={() => {
          closeFeatures()
          openEditor(featuresPlan)
        }}
      />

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
        description={
          toggleTarget?.status === 'inactive'
            ? 'Businesses can choose and renew this plan again.'
            : 'Current owners and their customers are not affected. They keep this plan until their end date, then it shows as Plan Deactivated. Nobody new can choose it.'
        }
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
