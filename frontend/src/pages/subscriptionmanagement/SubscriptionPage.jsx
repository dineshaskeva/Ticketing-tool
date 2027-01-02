import { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { Alert } from 'antd'
import {
  Building2,
  CalendarCheck,
  CalendarClock,
  Gauge,
  Headphones,
  LayoutGrid,
  ListOrdered,
  MessageSquareQuote,
  Plug,
  RefreshCw,
  Ticket,
  Users,
} from 'lucide-react'
import {
  Badge,
  Button,
  DetailPanel,
  DetailTile,
  PlanBadge,
  Tabs,
  UsageMeter,
} from '@/components/elements'
import { getTenantEntitlements } from '@/services/entitlementService'
import { isAgentRole, isStaffRole, normalizeRole } from '@/utils/domain/permissions'
import { getAccountStatus, getPlanClosure, getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCompanyBilling } from '@/hooks/useCompanyBilling'
import { selectTicketSettings } from '@/redux/slices/financeSlice'
import { addNotification } from '@/redux/slices/notificationsSlice'
import { submitTrialFeedback } from '@/redux/slices/platformSlice'
import { getDefaultIntegrations, getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { safeReadText, safeWriteText, STORAGE_KEYS } from '@/store/storageService'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { countTicketsThisMonth } from '@/utils/entities/ticketUtils'
import { PlanCompareTable } from '@/components/tabs/PlanCompareTable'
import { RenewPlanModal } from '@/components/modals/subscriptionmanagement/RenewPlanModal'
import { TrialFeedbackModal } from '@/components/modals/subscriptionmanagement/TrialFeedbackModal'

const DEFAULT_INTEGRATIONS = getDefaultIntegrations()

// The renewal reminder shows from this many days before the plan ends
const RENEWAL_REMINDER_DAYS = 7
const TABS = [
  { key: 'current', label: 'Current Plan & Usage' },
  { key: 'compare', label: 'Compare Plans' },
]
const ALL_MODULE_COUNT = getDefaultTicketingModules().length

export default function SubscriptionPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const activeTab = params.get('tab') === 'compare' ? 'compare' : 'current'
  const openTab = (tab) => setParams(tab === 'compare' ? { tab } : {}, { replace: true })
  const { invoices, requests } = useCompanyBilling()
  const unpaidInvoices = invoices.filter((inv) => inv.canPay)
  const openRenewal = requests.find((r) => r.isRenewal && !['approved', 'rejected'].includes(r.state))
  const [renewOpen, setRenewOpen] = useState(false)
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const trialFeedbacks = useSelector((s) => s.platform.trialFeedbacks) || []
  const integrations = useSelector((s) => s.platform.integrations) || DEFAULT_INTEGRATIONS

  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)

  const tenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.companyId) || null,
    [tenants, currentUser?.companyId]
  )

  const currentPlan = useMemo(
    () => plans.find((p) => p.id === tenant?.planId) || plans[0] || null,
    [plans, tenant?.planId]
  )

  const trial = getTrialStatus(tenant)
  const platform = useSelector((s) => s.platform)
  const entitlement = getTenantEntitlements(platform, currentUser?.companyId)

  const activeAgents = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          isAgentRole(normalizeRole(u.role, u.tier)) &&
          u.status === 'active'
      ).length,
    [users, currentUser?.companyId]
  )

  const totalStaff = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          isStaffRole(normalizeRole(u.role, u.tier)) &&
          u.status === 'active'
      ).length,
    [users, currentUser?.companyId]
  )

  const companyTicketCount = countTicketsThisMonth(tickets, currentUser?.companyId)

  const tenantSettings = useMemo(
    () => (currentUser?.companyId ? selectTicketSettings(store.getState(), currentUser.companyId) : {}),
    [currentUser?.companyId, store]
  )

  const myFeedbacks = useMemo(
    () => trialFeedbacks.filter((f) => f.tenantId === currentUser?.companyId),
    [trialFeedbacks, currentUser?.companyId]
  )

  // Modals
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [rating, setRating] = useState('5')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackError, setFeedbackError] = useState('')

  // Change 47: Automated trial-expiry reminders at 7 days, 3 days, 1 day
  useEffect(() => {
    if (!tenant || !trial.isTrial || trial.isExpired) return
    const milestones = [7, 3, 1]
    const matched = milestones.find((d) => trial.daysRemaining <= d)
    if (!matched) return
    const key = `${STORAGE_KEYS.TRIAL_REMINDER}-${tenant.id}-${matched}d`
    if (safeReadText(key) || !safeWriteText(key, new Date().toISOString())) return
    dispatch(addNotification({
      companyId: tenant.id,
      category: 'Subscription',
      title: `Trial expires in ${trial.daysRemaining} day(s)`,
      message: `Automated ${matched}-day trial expiry reminder dispatched via In-App, Email, and WhatsApp.`,
    }))
  }, [tenant, trial.isTrial, trial.isExpired, trial.daysRemaining, dispatch])

  if (!tenant) return null

  // A deactivated plan is only shown to a business on it, until its end date
  const closure = getPlanClosure(tenant, currentPlan)
  const shownPlans = plans.filter(
    (p) => p.status !== 'inactive' || (closure && !closure.isOver && p.id === currentPlan.id)
  )

  const maxAgents = currentPlan?.maxAgents || tenant.maxAgents || 5
  const maxTickets = currentPlan?.maxTicketsPerMonth || tenant.maxTicketsPerMonth || 250
  const maxDepartments = currentPlan?.maxDepartments || tenant.maxDepartments || 2
  const maxQueues = currentPlan?.maxQueues || tenant.maxQueues || 2

  const deptCount = (tenantSettings?.categories || []).length || 1
  const queueCount = (tenantSettings?.queues || []).length || 1
  const enabledIntegrationsCount = integrations.filter((i) => i.enabled).length

  const usageMeters = [
    { icon: Headphones, tone: 'purple', label: 'Support Agents', used: activeAgents, limit: maxAgents },
    { icon: Users, tone: 'green', label: 'Team Members', used: totalStaff, limit: maxAgents },
    { icon: Ticket, tone: 'sky', label: 'Monthly Tickets', used: companyTicketCount, limit: maxTickets },
    { icon: Building2, tone: 'indigo', label: 'Departments / Categories', used: deptCount, limit: maxDepartments },
    { icon: ListOrdered, tone: 'amber', label: 'Support Queues', used: queueCount, limit: maxQueues },
    { icon: Plug, tone: 'rose', label: 'Integrations', used: enabledIntegrationsCount, limit: Math.max(1, integrations.length) },
  ]

  const handleFeedbackSubmit = (e) => {
    e.preventDefault()
    setFeedbackError('')
    const res = dispatch(submitTrialFeedback({
      tenantId: tenant.id,
      submittedBy: currentUser.name,
      rating,
      feedback: feedbackText,
    }))
    if (!res.ok) {
      setFeedbackError(res.error)
      return
    }
    setFeedbackText('')
    setFeedbackOpen(false)
  }

  const canRenew = tenant.status === 'active' && !closure && !tenant.scheduledPlanId && !openRenewal
  const daysLeft = tenant.renewalDate ? dayjs(tenant.renewalDate.slice(0, 10)).diff(dayjs().startOf('day'), 'day') : null
  const isRenewalDue = canRenew && daysLeft !== null && daysLeft <= RENEWAL_REMINDER_DAYS

  const isAnnual = tenant.billingCycle === 'Annual'
  const price = isAnnual ? currentPlan?.annualPrice : currentPlan?.monthlyPrice
  const planName = trial.isTrial ? 'Trial' : currentPlan?.name || tenant.plan
  // The plan tag already says "Trial", so a running trial is simply Active
  const status = trial.isExpired
    ? { tone: 'amber', label: 'Expired' }
    : getAccountStatus(trial.isTrial ? { ...tenant, status: 'active' } : tenant, trial, currentPlan)

  return (
    <div className="stack-xl full-width">
      {/* Header */}
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">My Plan</h1>
          <p className="text-body text-muted mt-0-5">
            See your current plan and usage, and compare it with the other plans.
          </p>
        </div>
        {trial.isTrial && (
          <Button
            variant="secondary"
            leftIcon={<MessageSquareQuote className="icon-md" />}
            onClick={() => setFeedbackOpen(true)}
          >
            Submit Trial Feedback
          </Button>
        )}
      </div>

      {closure && (
        <Alert
          type={closure.isOver ? 'error' : 'warning'}
          showIcon
          title={
            closure.isOver
              ? `Your ${currentPlan.name} plan ended on ${formatDate(closure.endDate)} and is deactivated.`
              : `The ${currentPlan.name} plan is no longer offered.`
          }
          description={
            closure.isOver
              ? 'Please choose another plan under Compare Plans.'
              : `Nothing changes for now. You can use it until ${formatDate(closure.endDate)}, then please choose another plan.`
          }
        />
      )}

      {isRenewalDue && (
        <Alert
          type={daysLeft < 0 ? 'error' : 'warning'}
          showIcon
          title={
            daysLeft < 0
              ? `Your ${currentPlan.name} plan ended on ${formatDate(tenant.renewalDate)}.`
              : `Your ${currentPlan.name} plan ends ${daysLeft === 0 ? 'today' : `in ${daysLeft} day${daysLeft === 1 ? '' : 's'}`}.`
          }
          description="Renew it to keep the same plan. No approval is needed."
          action={<Button size="sm" onClick={() => setRenewOpen(true)}>Renew Plan</Button>}
        />
      )}

      {unpaidInvoices.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title={`${unpaidInvoices.length === 1 ? 'An invoice is' : `${unpaidInvoices.length} invoices are`} waiting for payment`}
          description="Pay and upload the payment proof to activate your plan."
          action={<Button size="sm" onClick={() => navigate('/owner/billing/invoices')}>View Invoices</Button>}
        />
      )}

      <Tabs tabs={TABS} activeTab={activeTab} onChange={openTab} />

      {activeTab === 'current' && (
        <>
          {/* Current plan */}
          <section className="detail-panel">
            <div className="detail-header">
              <div className="can-shrink">
                <div className="row wrap gap-2">
                  <PlanBadge name={planName} size="lg" />
                  <Badge tone={status.tone} dot>{status.label}</Badge>
                </div>
                <p className="text-small text-muted mt-2">
                  {trial.isTrial ? 'Full access to all ticketing features during your trial' : currentPlan?.tagline}
                </p>
              </div>
              <div className="row wrap gap-3-5">
                <div className="nowrap">
                  <strong className="plan-price">{trial.isTrial ? 'Free' : formatINR(price || 0)}</strong>
                  <span className="text-small text-muted">
                    {trial.isTrial ? ' for 14 days' : isAnnual ? ' / year' : ' / month'}
                  </span>
                </div>
                {canRenew && (
                  <Button leftIcon={<RefreshCw className="icon-md" />} onClick={() => setRenewOpen(true)}>
                    Renew Plan
                  </Button>
                )}
                {openRenewal && (
                  <Badge tone="sky" dot>Renewal: {openRenewal.stage}</Badge>
                )}
              </div>
            </div>
            <dl className="detail-facts">
              <DetailTile icon={RefreshCw} tone="green" label="Billing Cycle">
                {trial.isTrial ? 'Free trial' : isAnnual ? 'Annual' : 'Monthly'}
              </DetailTile>
              <DetailTile icon={CalendarCheck} tone="sky" label={trial.isTrial ? 'Trial Start' : 'Plan Start'}>
                {formatDate(tenant.subscriptionStartedAt || tenant.trialStartedAt || tenant.joinedAt)}
              </DetailTile>
              <DetailTile icon={CalendarClock} tone="amber" label={trial.isTrial ? 'Trial Ends' : closure ? 'Plan Ends' : 'Renews On'}>
                {formatDate(tenant.renewalDate || trial.trialEndsAt)}
              </DetailTile>
              <DetailTile icon={LayoutGrid} tone="purple" label="Features">
                {entitlement.enabledModules.length} of {ALL_MODULE_COUNT} included
              </DetailTile>
            </dl>
          </section>

          <DetailPanel icon={Gauge} title="Plan Usage">
            <div className="detail-tiles owner-usage-tiles">
              {usageMeters.map((meter) => <UsageMeter key={meter.label} {...meter} />)}
            </div>
          </DetailPanel>

          {/* Trial Feedback History + Response Tracking (Change 52) */}
          {myFeedbacks.length > 0 && (
            <DetailPanel icon={MessageSquareQuote} title="Submitted Trial Feedback">
              <div className="stack-sm-tight">
                {myFeedbacks.map((f) => (
                  <div
                    key={f.id}
                    className="stack-xs text-small rounded-3-border bg-surface-muted-body p-3-5"
                  >
                    <div className="row between wrap-gap-2">
                      <strong>Rating {f.rating}/5</strong>
                      <div className="row gap-2">
                        <Badge tone={f.adminReply ? 'emerald' : 'amber'}>
                          {f.adminReply ? 'Reviewed' : 'Pending Review'}
                        </Badge>
                        {f.respondedAt && (
                          <span className="text-muted">Responded {formatDate(f.respondedAt)}</span>
                        )}
                      </div>
                    </div>
                    <div>{f.feedback}</div>
                    {f.adminReply && (
                      <div className="rounded-2-border p-2-5 bg-surface-body">
                        <strong className="text-strong">Admin Reply:</strong> {f.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </DetailPanel>
          )}
        </>
      )}

      {activeTab === 'compare' && (
        <PlanCompareTable
          plans={shownPlans}
          currentPlanId={trial.isTrial ? null : currentPlan?.id}
          onRequest={(plan) => navigate(`/owner/subscriptions/requests?plan=${plan.id}`)}
        />
      )}

      <RenewPlanModal open={renewOpen} tenant={tenant} plan={currentPlan} price={price || 0} onClose={() => setRenewOpen(false)} />

      {/* Submit Trial Feedback Modal */}
      <TrialFeedbackModal
        feedbackOpen={feedbackOpen}
        setFeedbackOpen={setFeedbackOpen}
        rating={rating}
        setRating={setRating}
        feedbackText={feedbackText}
        setFeedbackText={setFeedbackText}
        feedbackError={feedbackError}
        handleFeedbackSubmit={handleFeedbackSubmit}
      />

    </div>
  )
}
