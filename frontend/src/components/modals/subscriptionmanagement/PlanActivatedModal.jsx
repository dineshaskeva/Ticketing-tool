import { ArrowRight } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Button, ConfettiBurst, ConfettiCheck, Modal, PlanBadge } from '@/components/elements'
import { dismissPlanCelebration } from '@/redux/slices/platformSlice'
import { normalizeRole } from '@/utils/domain/permissions'
import { getPlanStyle } from '@/utils/entities/planStyle'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

/**
 * Congratulates the business owner once after a paid plan starts or is renewed.
 * It opens on any page, or at the next login when the owner was away, and stays until "View My Plan" is clicked.
 */
export function PlanActivatedModal() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const isOwner = Boolean(currentUser) && normalizeRole(currentUser.role, currentUser.tier) === 'BUSINESS_OWNER'
  const tenant = useSelector((s) => s.platform.tenants.find((t) => t.id === currentUser?.companyId))
  const request = useSelector((s) =>
    s.platform.subscriptionRequests
      .filter((r) => r.celebrate && r.tenantId === currentUser?.companyId)
      .reduce((latest, r) => (!latest || r.reviewedAt > latest.reviewedAt ? r : latest), null)
  )
  if (!isOwner || !tenant || !request) return null

  const plan = request.requestedPlanName
  const isRenewal = request.requestType === 'Renewal'
  const previousPlan = /trial/i.test(request.currentPlanName) ? 'Trial' : request.currentPlanName
  const viewPlan = () => {
    dispatch(dismissPlanCelebration(tenant.id))
    navigate('/owner/subscriptions/plans')
  }

  const facts = [
    ['Billing Cycle', request.cycle],
    ['Amount Paid', formatINR(request.amount)],
    ['Active Until', formatDate(tenant.renewalDate)],
  ]

  // Without onClose the card stays open until the button is clicked
  return (
    <Modal open size="md" className="plan-activated-modal">
      <div className={`plan-activated plan-tone-${getPlanStyle(plan).color}`}>
        <div className="plan-activated-banner">
          <ConfettiCheck size="lg" />
          <h2 className="plan-activated-title">Congratulations!</h2>
          <p className="plan-activated-text">
            {isRenewal ? 'Your plan is renewed. Thank you for staying with us.' : 'Payment verified. Your new plan is active.'}
          </p>
        </div>
        <ConfettiBurst loop />

        <div className="plan-activated-body">
          <div className="row wrap justify-center gap-2">
            {!isRenewal && previousPlan && previousPlan !== plan && (
              <>
                <PlanBadge name={previousPlan} />
                <ArrowRight className="icon-sm text-muted" role="img" aria-label="to" />
              </>
            )}
            <PlanBadge name={plan} size="lg" />
          </div>
          <dl className="plan-activated-facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-small text-muted">{label}</dt>
                <dd className="detail-tile-value">{value}</dd>
              </div>
            ))}
          </dl>
          <Button size="lg" className="full-width" rightIcon={<ArrowRight className="icon-md" />} onClick={viewPlan}>
            View My Plan
          </Button>
        </div>
      </div>
    </Modal>
  )
}
