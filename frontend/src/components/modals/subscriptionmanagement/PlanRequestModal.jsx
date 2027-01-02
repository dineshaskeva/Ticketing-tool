import { useState } from 'react'
import { Alert, Radio, Segmented } from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import { Badge, Button, Form, Modal, PlanBadge, Textarea } from '@/components/elements'
import { submitPlanChangeRequest } from '@/redux/slices/platformSlice'
import { getPlanSavePercent } from '@/utils/entities/planUtils'
import { formatINR } from '@/utils/helpers/formatters'

function RequestForm({ initialPlanId, onClose }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tenant = useSelector((s) => s.platform.tenants.find((t) => t.id === currentUser?.companyId))
  const allPlans = useSelector((s) => s.platform.plans)
  const plans = allPlans.filter((p) => p.status !== 'inactive')
  const isTrial = tenant?.status === 'trial'

  const [planId, setPlanId] = useState(plans.some((p) => p.id === initialPlanId) ? initialPlanId : '')
  const [cycle, setCycle] = useState('Monthly')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')

  const isAnnual = cycle === 'Annual'
  const selected = plans.find((p) => p.id === planId)
  const isCurrent = (plan) => !isTrial && plan.id === tenant?.planId && cycle === (tenant?.billingCycle || 'Monthly')
  const canSubmit = selected && !isCurrent(selected)

  const handleSubmit = () => {
    const res = dispatch(submitPlanChangeRequest({
      tenantId: tenant.id,
      requestedPlanId: planId,
      cycle,
      notes,
      submittedBy: currentUser.name,
    }))
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      {error && <Alert type="error" showIcon title={error} />}

      <div>
        <div className="text-small text-semibold text-body-2 mb-2">Billing Cycle</div>
        <Segmented block value={cycle} onChange={setCycle} options={['Monthly', 'Annual']} aria-label="Billing cycle" />
      </div>

      <div>
        <div className="text-small text-semibold text-body-2 mb-2">Select Plan</div>
        <Radio.Group value={planId} onChange={(e) => setPlanId(e.target.value)} className="plan-options" aria-label="Plan">
          {plans.map((plan) => {
            const save = isAnnual ? getPlanSavePercent(plan) : 0
            return (
              <Radio key={plan.id} value={plan.id} disabled={isCurrent(plan)} className="plan-option">
                <span className="row between wrap gap-2">
                  <span className="row gap-2">
                    <PlanBadge name={plan.name} />
                    {isCurrent(plan) && <Badge tone="emerald">Current</Badge>}
                    {save > 0 && <Badge tone="amber">Save {save}%</Badge>}
                  </span>
                  <span>
                    <strong className="text-strong">{formatINR(isAnnual ? plan.annualPrice : plan.monthlyPrice)}</strong>
                    <span className="text-small text-muted"> / {isAnnual ? 'year' : 'month'}</span>
                  </span>
                </span>
                <span className="text-small text-muted">
                  {plan.maxAgents} agents · {plan.maxTicketsPerMonth.toLocaleString('en-IN')} tickets a month
                </span>
              </Radio>
            )
          })}
        </Radio.Group>
      </div>

      <Textarea
        label="Notes (Optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Anything ASKEVA should know about this request"
        rows={2}
      />
      <p className="text-small text-muted">Prices are before GST. You pay only after ASKEVA approves and sends the invoice.{!isTrial && ' To keep the same plan, use Renew Plan in My Plan.'}</p>

      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={!canSubmit}>Submit for Approval</Button>
      </div>
    </Form>
  )
}

/** The business owner picks a plan here and sends the request to ASKEVA. */
export function PlanRequestModal({ open, initialPlanId, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Request a Plan" description="ASKEVA reviews your request before the plan changes." size="lg">
      <RequestForm initialPlanId={initialPlanId} onClose={onClose} />
    </Modal>
  )
}
