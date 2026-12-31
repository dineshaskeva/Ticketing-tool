import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MessageCircle,
  MessageSquareQuote,
} from 'lucide-react'
import { Badge, Button, Form, Input, Select, Table } from '@/components/elements'
import { getTenantEntitlements } from '@/services/entitlementService'
import { isAgentRole, isStaffRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { selectTicketSettings } from '@/redux/slices/financeSlice'
import { addNotification } from '@/redux/slices/notificationsSlice'
import {
  requestIntegrationAddon,
  submitInvoicePaymentProof,
  submitPlanChangeRequest,
  submitTrialFeedback,
} from '@/redux/slices/platformSlice'
import { getDefaultIntegrations } from '@/utils/entities/platformUtils'
import { cn } from '@/utils/helpers/cn'
import { safeReadText, safeWriteText, STORAGE_KEYS } from '@/store/storageService'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { getCompareModules } from '@/utils/entities/subscriptionUtils'
import { TrialFeedbackModal } from '@/components/modals/subscriptionmanagement/TrialFeedbackModal'
import { ComparePlanModal } from '@/components/modals/subscriptionmanagement/ComparePlanModal'
import { PlanChangeModal } from '@/components/modals/subscriptionmanagement/PlanChangeModal'
import { ViewInvoiceModal } from '@/components/modals/subscriptionmanagement/ViewInvoiceModal'
import { UploadProofModal } from '@/components/modals/subscriptionmanagement/UploadProofModal'

const DEFAULT_INTEGRATIONS = getDefaultIntegrations()

const COMPARE_MODULES = getCompareModules()

export default function SubscriptionPage() {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const invoices = useSelector((s) => s.platform.invoices) || []
  const subscriptionRequests = useSelector((s) => s.platform.subscriptionRequests) || []
  const paymentVerifications = useSelector((s) => s.platform.paymentVerifications) || []
  const trialFeedbacks = useSelector((s) => s.platform.trialFeedbacks) || []
  const integrations = useSelector((s) => s.platform.integrations) || DEFAULT_INTEGRATIONS
  const integrationRequests = useSelector((s) => s.platform.integrationRequests) || []

  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)

  const [addonIntegration, setAddonIntegration] = useState(DEFAULT_INTEGRATIONS[0]?.name || 'Gmail')
  const [addonNotes, setAddonNotes] = useState('')
  const [showSideBySideCompare, setShowSideBySideCompare] = useState(false)
  const [trialChannels, setTrialChannels] = useState({ inApp: true, email: true, whatsapp: true })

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

  const companyTicketCount = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId).length,
    [tickets, currentUser?.companyId]
  )

  const tenantSettings = useMemo(
    () => (currentUser?.companyId ? selectTicketSettings(store.getState(), currentUser.companyId) : {}),
    [currentUser?.companyId, store]
  )

  const myRequests = useMemo(
    () => subscriptionRequests.filter((r) => r.tenantId === currentUser?.companyId),
    [subscriptionRequests, currentUser?.companyId]
  )

  const myPayments = useMemo(
    () => paymentVerifications.filter((p) => p.tenantId === currentUser?.companyId),
    [paymentVerifications, currentUser?.companyId]
  )

  const myInvoices = useMemo(
    () => invoices.filter((inv) => inv.tenantId === currentUser?.companyId),
    [invoices, currentUser?.companyId]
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

  // Step 1: Plan Comparison Modal (Image 3 style without Pay button)
  const [comparePlan, setComparePlan] = useState(null)
  const [compareCycle, setCompareCycle] = useState('Monthly')

  // Step 2: Request Plan Change Modal (Image 4 style)
  const [requestOpen, setRequestOpen] = useState(false)
  const [reqPlanId, setReqPlanId] = useState(currentPlan?.id || 'plan-growth')
  const [reqCycle, setReqCycle] = useState('Monthly')
  const [reqNotes, setReqNotes] = useState('')
  const [reqError, setReqError] = useState('')

  // Step 3: Approve Invoice & Upload Payment Proof Modal
  const [viewInvoiceTarget, setViewInvoiceTarget] = useState(null)
  const [proofTarget, setProofTarget] = useState(null)
  const [txRef, setTxRef] = useState('')
  const [proofName, setProofName] = useState('')
  const [proofImageUrl, setProofImageUrl] = useState('')
  const [proofFileSizeKb, setProofFileSizeKb] = useState(0)
  const [proofError, setProofError] = useState('')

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

  const maxAgents = currentPlan?.maxAgents || tenant.maxAgents || 5
  const maxTickets = currentPlan?.maxTicketsPerMonth || tenant.maxTicketsPerMonth || 250
  const maxDepartments = currentPlan?.maxDepartments || tenant.maxDepartments || 2
  const maxQueues = currentPlan?.maxQueues || tenant.maxQueues || 2
  const maxMessages = currentPlan?.maxMessagesPerMonth || tenant.maxMessagesPerMonth || 1000

  const deptCount = (tenantSettings?.categories || []).length || 1
  const queueCount = (tenantSettings?.queues || []).length || 1
  const enabledIntegrationsCount = integrations.filter((i) => i.enabled).length

  const usageMeters = [
    { label: 'Support Agents', used: activeAgents, limit: maxAgents },
    { label: 'Team Members', used: totalStaff, limit: maxAgents },
    { label: 'Monthly Tickets', used: companyTicketCount, limit: maxTickets },
    { label: 'Departments / Categories', used: deptCount, limit: maxDepartments },
    { label: 'Support Queues', used: queueCount, limit: maxQueues },
    { label: 'Integrations', used: enabledIntegrationsCount, limit: Math.max(1, integrations.length) },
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

  const handlePlanRequestSubmit = (e) => {
    e.preventDefault()
    setReqError('')
    const res = dispatch(submitPlanChangeRequest({
      tenantId: tenant.id,
      requestedPlanId: reqPlanId,
      cycle: reqCycle,
      notes: reqNotes,
      submittedBy: currentUser.name,
    }))
    if (!res.ok) {
      setReqError(res.error)
      return
    }
    setReqNotes('')
    setRequestOpen(false)
  }

  const openCompareModal = (plan) => {
    setComparePlan(plan)
    setCompareCycle('Monthly')
  }

  const proceedToRequestPlan = () => {
    if (!comparePlan) return
    setReqPlanId(comparePlan.id)
    setReqCycle(compareCycle)
    setReqError('')
    setComparePlan(null)
    setRequestOpen(true)
  }

  const awaitingPaymentReqs = myRequests.filter((r) => r.status === 'invoice_sent')

  const handleProofSubmit = (e) => {
    e.preventDefault()
    if (!proofTarget) return
    setProofError('')
    const res = dispatch(submitInvoicePaymentProof({
      requestId: proofTarget.requestId,
      invoiceId: proofTarget.invoiceId,
      tenantId: tenant.id,
      transactionRef: txRef,
      proofName,
      proofImageUrl,
      submittedBy: currentUser.name,
    }))
    if (!res.ok) {
      setProofError(res.error)
      return
    }
    setTxRef('')
    setProofName('')
    setProofImageUrl('')
    setProofTarget(null)
  }

  const requestById = new Map(myRequests.map((r) => [r.id, r]))
  const matchedReqIds = new Set(myInvoices.map((inv) => inv.requestId).filter(Boolean))

  const historyRows = [
    ...myInvoices.map((inv) => {
      const linkedReq = inv.requestId ? requestById.get(inv.requestId) : null
      return {
        id: inv.invoiceNumber || inv.id,
        rawInvoiceId: inv.id,
        requestId: inv.requestId || linkedReq?.id || null,
        invoiceObj: inv,
        plan: inv.planName || inv.plan || tenant.plan,
        type: inv.requestType || linkedReq?.requestType || 'billing',
        cycle: inv.cycle || 'Monthly',
        amount: inv.total || inv.amount || 0,
        date: formatDate(inv.issuedAt || inv.date || inv.createdAt),
        status: inv.status === 'paid' || inv.status === 'Paid' ? 'Paid' : inv.status || 'Pending',
        tone:
          inv.status === 'paid' || inv.status === 'Paid'
            ? 'emerald'
            : inv.status === 'Proof Submitted'
            ? 'sky'
            : 'amber',
        canPay: inv.status === 'Awaiting Payment',
      }
    }),
    ...myRequests
      .filter((req) => !req.invoiceId && !matchedReqIds.has(req.id))
      .map((req) => ({
        id: req.id.toUpperCase(),
        rawInvoiceId: null,
        requestId: req.id,
        invoiceObj: null,
        plan: req.requestedPlanName,
        type: req.requestType || 'plan change',
        cycle: req.cycle || 'Monthly',
        amount: req.amount || 0,
        date: formatDate(req.submittedAt),
        status:
          req.status === 'approved'
            ? 'Approved'
            : req.status === 'rejected'
            ? 'Rejected'
            : req.status === 'proof_submitted'
            ? 'Proof Submitted'
            : 'Pending Invoice',
        tone:
          req.status === 'approved'
            ? 'emerald'
            : req.status === 'rejected'
            ? 'rose'
            : req.status === 'proof_submitted'
            ? 'sky'
            : 'amber',
        canPay: false,
      })),
  ]

  const activeFeatures = (entitlement.enabledModules || currentPlan?.enabledModules || []).slice(0, 4)

  return (
    <div className="stack-xl full-width">
      {/* Header */}
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small-bold">Subscription &amp; Billing</h1>
          <p className="text-body text-muted mt-0-5">
            View your active plan, live resource usage, compare plans, and request upgrades.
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

      

      {/* Row 1: Current Active Plan + Live Resource & Entitlement Usage (Image 1) */}
      <div className="grid-1 gap-5 dashboard-grid-tight">
        <div className="stack-column-gap-4 rounded-4-border-80 between p-6-bg-surface-shadow subscription-current-active-plan-card">
          <div className="stack-sm">
            <div className="row between gap-2">
              <span className="text-body bold text-strong-2">Current Active Plan</span>
              <Badge
                tone={
                  trial.isExpired || tenant.status === 'suspended'
                    ? 'rose'
                    : trial.isTrial
                    ? 'sky'
                    : 'emerald'
                }
              >
                {trial.isExpired
                  ? 'Trial Expired'
                  : trial.isTrial
                  ? '14-Day Trial'
                  : tenant.status === 'active'
                  ? 'Active'
                  : 'Inactive'}
              </Badge>
            </div>

            <div>
              <div className="text-3xl text-28a735 bold">
                {trial.isTrial
                  ? '14-Day Free Trial'
                  : `${currentPlan?.name || tenant.plan} Plan — ${formatINR(
                      currentPlan?.monthlyPrice || 0
                    )}`}
                {!trial.isTrial && (
                  <span className="text-body text-muted normal"> / month</span>
                )}
              </div>
              <p className="text-small text-muted mt-1">
                {trial.isTrial
                  ? 'Full access to trial-eligible ticketing features'
                  : currentPlan?.tagline || 'Active organization subscription'}
              </p>
              <div className="text-small text-secondary mt-2">
                Cycle: <strong className="text-title">Monthly</strong> · Period Start:{' '}
                <strong className="text-title">
                  {formatDate(tenant.subscriptionStartedAt || tenant.trialStartedAt || tenant.joinedAt)}
                </strong>{' '}
                · Next Renewal:{' '}
                <strong className="text-title">
                  {formatDate(tenant.renewalDate || trial.trialEndsAt)}
                </strong>
              </div>
            </div>

            <div className="field-stack pt-2">
              {activeFeatures.map((feat) => (
                <div key={feat} className="row text-small text-body-2 gap-2">
                  <CheckCircle2 className="icon-sm text-28a735 keep-size" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow subscription-live-resource-entitlement-card">
          <div className="text-body bold text-strong-2">
            Live Resource &amp; Entitlement Usage
          </div>
          <div className="grid-1 subscription-grid">
            {usageMeters.map((m) => {
              const pct = Math.min(100, Math.round((m.used / Math.max(1, m.limit)) * 100))
              return (
                <div key={m.label} className="field-stack">
                  <div className="row text-small between">
                    <span className="medium text-body-2">{m.label}</span>
                    <span className="bold-tabular-strong">
                      {m.used} / {m.limit}
                    </span>
                  </div>
                  <div className="row gap-2-5">
                    <div className="rounded-full overflow-hidden fill-space bg-surface-subtle h-2">
                      <div
                        className="rounded-full bg-28a735 h-100"
                        style={{ width: `${Math.max(m.used > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                    <span className="text-right text-11px text-muted medium tabular subscription-pct-label">
                      {pct}%
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Compare Plans — Upgrade or Downgrade (Image 1 bottom + Change 48 Side-by-Side) */}
      <div className="card">
        <div className="row between wrap-gap-2">
          <h2 className="text-large bold text-strong-2">
            Compare Plans — Upgrade or Downgrade
          </h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowSideBySideCompare((v) => !v)}
          >
            {showSideBySideCompare ? 'Hide Side-by-Side Matrix' : 'Plan Comparison View'}
          </Button>
        </div>

        {showSideBySideCompare && (
          <div className="rounded-3-border table-scroll">
            <Table
              columns={[
                {
                  key: 'label',
                  label: 'Feature / Limit',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'medium text-body-2 p-2x4',
                },
                ...plans.map((p) => ({
                  key: p.id,
                  label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
                  headerClassName: 'text-semibold p-2-5x4 text-strong-2',
                  className: 'text-semibold p-2x4',
                  render: (row) => row.show(p),
                })),
              ]}
              data={[
                { label: 'Agent Capacity', show: (p) => p.maxAgents },
                { label: 'Monthly Ticket Limit', show: (p) => `${p.maxTicketsPerMonth}/mo` },
                { label: 'Departments / Queues', show: (p) => `${p.maxDepartments} / ${p.maxQueues}` },
                {
                  label: 'SLA Features',
                  show: (p) =>
                    (p.enabledModules || []).includes('SLA Escalations & Alerts') ? (
                      <Badge tone="emerald">Included</Badge>
                    ) : (
                      <Badge tone="slate">Basic</Badge>
                    ),
                },
                ...COMPARE_MODULES.map((mod) => ({
                  label: mod,
                  show: (p) =>
                    (p.enabledModules || []).includes(mod) ? (
                      <span className="text-success-700">Included</span>
                    ) : (
                      <span className="text-faint">—</span>
                    ),
                })),
              ]}
              rowKey="label"
              headerRowClassName="border-bottom bg-surface-muted-body"
              className="text-small"
            />
          </div>
        )}
        <div className="grid-1 gap-4 subscription-grid-2">
          {plans.map((p) => {
            const isCurrent = !trial.isTrial && p.id === currentPlan?.id
            const isUpgrade = trial.isTrial || p.monthlyPrice >= (currentPlan?.monthlyPrice || 0)
            return (
              <div
                key={p.id}
                className={cn(
                  'stack-column-gap-4 between p-5 smooth outlined subscription-name-panel',
                  isCurrent
                    ? 'border-28a735 subscription-name-panel-current'
                    : 'border-border bg-surface'
                )}
              >
                <div className="stack-sm">
                  <div className="row between gap-2">
                    <h3 className="text-large bold text-strong-2">{p.name}</h3>
                    {isCurrent && <Badge tone="emerald">Current</Badge>}
                  </div>
                  <div className="page-title-wide">
                    {formatINR(p.monthlyPrice)}
                    <span className="text-small text-muted normal"> /mo</span>
                  </div>
                  <div className="stack-tight text-small text-secondary">
                    <div>
                      Agents: <strong className="text-strong">{p.maxAgents}</strong>
                    </div>
                    <div>
                      Departments: <strong className="text-strong">{p.maxDepartments}</strong>
                    </div>
                    <div>
                      Queues: <strong className="text-strong">{p.maxQueues}</strong>
                    </div>
                    <div>
                      Tickets: <strong className="text-strong">{p.maxTicketsPerMonth}/mo</strong>
                    </div>
                    <div>
                      Messages: <strong className="text-strong">{p.maxMessagesPerMonth}/mo</strong>
                    </div>
                  </div>
                </div>

                {isCurrent ? (
                  <Button
                    variant="plain"
                    disabled
                    className="text-small text-faint text-semibold full-width rounded-3 subscription-active-plan-button"
                  >
                    Active Plan
                  </Button>
                ) : isUpgrade ? (
                  <Button
                    variant="plain"
                    onClick={() => openCompareModal(p)}
                    className="inline-row text-small gap-1-5 text-semibold full-width subscription-open-compare-modal-button"
                  >
                    <ArrowUp className="icon-sm" />
                    Upgrade to {p.name}
                  </Button>
                ) : (
                  <Button
                    variant="plain"
                    onClick={() => openCompareModal(p)}
                    className="subscription-open-compare-modal-button-2"
                  >
                    <ArrowDown className="icon-sm" />
                    Downgrade to {p.name}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Plan Requests & Payment Verification Status Timeline (Change 49) */}
      {myRequests.length > 0 && (
        <div className="card">
          <div className="text-body bold text-strong-2">
            Plan Requests &amp; Payment Verification Status
          </div>
          <div className="stack-sm">
            {myRequests.map((req) => {
              const steps = ['Submitted', 'Under Review', 'Payment Verified', req.status === 'rejected' ? 'Rejected' : 'Approved']
              const activeIdx =
                req.status === 'approved' || req.status === 'rejected'
                  ? 3
                  : req.status === 'proof_submitted'
                  ? 2
                  : req.status === 'invoice_sent'
                  ? 1
                  : 0
              return (
                <div key={req.id} className="stack-sm rounded-3-border p-4-bg-surface-muted">
                  <div className="row text-small between wrap-gap-2">
                    <div className="bold text-strong-2">
                      {req.requestedPlanName} ({req.cycle}) · {formatINR(req.amount || 0)}
                    </div>
                    <span className="text-muted">Submitted {formatDate(req.submittedAt)}</span>
                  </div>
                  <div className="gap-2 grid subscription-grid-3">
                    {steps.map((label, idx) => {
                      const done = idx <= activeIdx
                      const isRejected = req.status === 'rejected' && idx === 3
                      return (
                        <div key={label} className="stack-tight">
                          <div
                            className={cn(
                              'rounded-full h-1-5',
                              isRejected ? 'bar-danger' : done ? 'bg-28a735' : 'bar-neutral'
                            )}
                          />
                          <div
                            className={cn(
                              'text-11px text-semibold',
                              isRejected ? 'text-danger-dark' : done ? 'text-strong' : 'text-faint'
                            )}
                          >
                            {label}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {(req.adminRemarks || req.notes) && (
                    <div className="text-small rounded-2-border text-secondary bg-surface p-2x3">
                      <strong className="text-title">Admin Remarks:</strong>{' '}
                      {req.adminRemarks || req.notes}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Pending Invoices Received from Super Admin */}
      {awaitingPaymentReqs.length > 0 && (
        <div className="stack-sm p-5 subscription-invoice-received-super-panel">
          <div className="text-body bold subscription-invoice-received-super-text">
            Invoice Received from Super Admin — Payment &amp; Proof Required
          </div>
          <div className="stack-xs">
            {awaitingPaymentReqs.map((req) => (
              <div
                key={req.id}
                className="row text-small between gap-3 wrap subscription-invoice-card"
              >
                <div>
                  <div className="bold text-strong-2">
                    Invoice {req.invoiceId} · {req.requestedPlanName} ({req.cycle} ·{' '}
                    {formatINR(req.amount)})
                  </div>
                  <div className="text-muted mt-0-5">
                    Approve this invoice, complete payment, and upload payment proof to activate your plan.
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    setProofError('')
                    setTxRef('')
                    setProofName('')
                    setProofImageUrl('')
                    setProofTarget({
                      requestId: req.id,
                      invoiceId: req.invoiceId,
                      planName: req.requestedPlanName,
                      cycle: req.cycle,
                      amount: req.amount,
                    })
                  }}
                >
                  Approve, Pay &amp; Upload Proof
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Row 3: Billing & Subscription History (Image 2) */}
      <div className="table-card">
        <div className="p-4x6 border-bottom-light">
          <h2 className="text-body bold text-strong-2">
            Billing &amp; Subscription History ({historyRows.length})
          </h2>
        </div>
        {historyRows.length === 0 ? (
          <div className="text-center-muted text-small p-8">
            No billing or plan change history yet.
          </div>
        ) : (
          <div className="table-scroll">
            <Table
              columns={[
                {
                  key: 'invoice_ref',
                  label: 'Invoice / Ref #',
                  headerClassName: 'text-semibold p-3x5',
                  className: 'mono-bold text-strong-2 data-cell-wide',
                  render: (row) => row.id,
                },
                {
                  key: 'plan',
                  label: 'Plan',
                  headerClassName: 'text-semibold data-cell-compact',
                  className: 'data-cell',
                  render: (row) => <Badge tone="emerald">{row.plan}</Badge>,
                },
                {
                  key: 'type',
                  label: 'Type',
                  headerClassName: 'text-semibold data-cell-compact',
                  className: 'data-cell-secondary',
                  render: (row) => row.type,
                },
                {
                  key: 'cycle',
                  label: 'Cycle',
                  headerClassName: 'text-semibold data-cell-compact',
                  className: 'data-cell-body',
                  render: (row) => row.cycle,
                },
                {
                  key: 'amount',
                  label: 'Amount',
                  headerClassName: 'text-semibold data-cell-compact',
                  className: 'text-semibold data-cell text-strong-2',
                  render: (row) => formatINR(row.amount),
                },
                {
                  key: 'date',
                  label: 'Date',
                  headerClassName: 'text-semibold data-cell-compact',
                  className: 'data-cell-secondary',
                  render: (row) => row.date,
                },
                {
                  key: 'status',
                  label: 'Status',
                  headerClassName: 'text-semibold p-3x5',
                  className: 'data-cell-wide',
                  render: (row) => <Badge tone={row.tone}>{row.status}</Badge>,
                },
                {
                  key: 'action',
                  label: 'Action',
                  headerClassName: 'text-right text-semibold p-3x5',
                  className: 'text-right nowrap data-cell-wide',
                  render: (row) => (
                    <div className="inline-row-wide">
                      {row.invoiceObj && (
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<Eye className="icon-sm" />}
                          onClick={() => setViewInvoiceTarget(row)}
                        >
                          View Invoice
                        </Button>
                      )}
                      {row.canPay && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setProofError('')
                            setTxRef('')
                            setProofName('')
                            setProofImageUrl('')
                            setProofTarget({
                              requestId: row.requestId,
                              invoiceId: row.rawInvoiceId || row.id,
                              planName: row.plan,
                              cycle: row.cycle,
                              amount: row.amount,
                            })
                          }}
                        >
                          Approve &amp; Pay
                        </Button>
                      )}
                      {!row.invoiceObj && !row.canPay && <span className="text-faint">—</span>}
                    </div>
                  ),
                },
              ]}
              data={historyRows}
              rowKey={(row, idx) => `${row.id}-${idx}`}
              headerRowClassName="text-muted border-bottom-light bg-surface-muted-70"
              rowClassName="subscription-id-table-row"
              className="text-small"
            />
          </div>
        )}
      </div>

      {/* Integration Add-on Requests */}
      <div className="stack-md p-5-bg-surface-shadow rounded-4-border-80">
        <div>
          <div className="text-body bold text-strong-2">Integration Add-on Requests</div>
          <div className="text-small text-muted">
            Request additional platform integrations for your organization.
          </div>
        </div>
        <Form
          onSubmit={(e) => {
            e.preventDefault()
            if (!tenant) return
            const res = dispatch(requestIntegrationAddon({
              tenantId: tenant.id,
              integrationName: addonIntegration,
              notes: addonNotes,
              requestedBy: currentUser?.name,
            }))
            if (res?.ok) setAddonNotes('')
          }}
          className="gap-3 stack-column subscription-request-add-form"
        >
          <Select
            wrapperClassName="search-width"
            value={addonIntegration}
            onChange={(e) => setAddonIntegration(e.target.value)}
            options={DEFAULT_INTEGRATIONS.filter((i) => i.category === 'communication').map((i) => ({
              value: i.name,
              label: i.name,
            }))}
          />
          <Input
            value={addonNotes}
            onChange={(e) => setAddonNotes(e.target.value)}
            placeholder="Optional business use-case note..."
          />
          <Button type="submit" className="keep-size">
            Request Add-on
          </Button>
        </Form>

        {integrationRequests.filter((r) => r.tenantId === tenant?.id).length > 0 && (
          <div className="rounded-3-border table-scroll">
            <Table
              columns={[
                {
                  key: 'requested_integration',
                  label: 'Requested Integration',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'text-semibold p-2-5x4 text-strong-2',
                  render: (r) => r.integrationName,
                },
                {
                  key: 'submission_date',
                  label: 'Submission Date',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'text-secondary p-2-5x4',
                  render: (r) => formatDate(r.createdAt || r.submittedAt || new Date().toISOString()),
                },
                {
                  key: 'approval_status',
                  label: 'Approval Status',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'p-2-5x4',
                  render: (r) => (
                    <Badge
                      tone={
                        r.status === 'approved' ? 'emerald' : r.status === 'rejected' ? 'rose' : 'amber'
                      }
                    >
                      {r.status}
                    </Badge>
                  ),
                },
                {
                  key: 'admin_remarks',
                  label: 'Admin Remarks',
                  headerClassName: 'text-semibold p-2-5x4',
                  className: 'text-secondary p-2-5x4',
                  render: (r) => r.adminRemarks || r.notes || 'Pending Super Admin review',
                },
              ]}
              data={integrationRequests
                  .filter((r) => r.tenantId === tenant?.id)}
              rowKey="id"
              headerRowClassName="border-bottom text-muted bg-surface-muted"
              className="text-small"
            />
          </div>
        )}
      </div>

      {/* Trial Feedback History + Response Tracking (Change 52) */}
      {myFeedbacks.length > 0 && (
        <div className="stack-sm p-5-bg-surface-shadow rounded-4-border-80">
          <div className="text-body bold text-strong-2">Submitted Trial Feedback</div>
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
        </div>
      )}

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

      {/* Step 1: Plan Comparison Modal (Image 3 style — Pay button removed, Request Plan added) */}
      <ComparePlanModal
        tenant={tenant}
        currentPlan={currentPlan}
        trial={trial}
        entitlement={entitlement}
        comparePlan={comparePlan}
        setComparePlan={setComparePlan}
        compareCycle={compareCycle}
        setCompareCycle={setCompareCycle}
        maxAgents={maxAgents}
        maxTickets={maxTickets}
        maxDepartments={maxDepartments}
        maxQueues={maxQueues}
        maxMessages={maxMessages}
        proceedToRequestPlan={proceedToRequestPlan}
      />

      {/* Step 2: Request Plan Change Modal (Image 4) */}
      <PlanChangeModal
        plans={plans}
        requestOpen={requestOpen}
        setRequestOpen={setRequestOpen}
        reqPlanId={reqPlanId}
        setReqPlanId={setReqPlanId}
        reqCycle={reqCycle}
        setReqCycle={setReqCycle}
        reqNotes={reqNotes}
        setReqNotes={setReqNotes}
        reqError={reqError}
        handlePlanRequestSubmit={handlePlanRequestSubmit}
      />

      {/* View Proforma Invoice Modal (Business Owner) */}
      <ViewInvoiceModal
        tenant={tenant}
        viewInvoiceTarget={viewInvoiceTarget}
        setViewInvoiceTarget={setViewInvoiceTarget}
        setProofTarget={setProofTarget}
        setTxRef={setTxRef}
        setProofName={setProofName}
        setProofImageUrl={setProofImageUrl}
        setProofError={setProofError}
      />

      {/* Step 3: Approve Invoice & Upload Payment Proof Modal */}
      <UploadProofModal
        proofTarget={proofTarget}
        setProofTarget={setProofTarget}
        txRef={txRef}
        setTxRef={setTxRef}
        proofName={proofName}
        setProofName={setProofName}
        proofImageUrl={proofImageUrl}
        setProofImageUrl={setProofImageUrl}
        proofFileSizeKb={proofFileSizeKb}
        setProofFileSizeKb={setProofFileSizeKb}
        proofError={proofError}
        setProofError={setProofError}
        handleProofSubmit={handleProofSubmit}
      />
    </div>
  )
}
