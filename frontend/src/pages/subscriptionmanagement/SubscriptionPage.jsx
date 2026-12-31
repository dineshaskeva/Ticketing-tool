import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  Rocket,
  Upload,
  X,
} from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/elements'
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
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { getCompareModules } from '@/utils/entities/subscriptionUtils'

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
    const key = `askeva-trial-rem-${tenant.id}-${matched}d`
    try {
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, new Date().toISOString())
      dispatch(addNotification({
        companyId: tenant.id,
        category: 'Subscription',
        title: `Trial expires in ${trial.daysRemaining} day(s)`,
        message: `Automated ${matched}-day trial expiry reminder dispatched via In-App, Email, and WhatsApp.`,
      }))
    } catch {
      // ignore
    }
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
            <table className="text-small data-table">
              <thead>
                <tr className="border-bottom bg-surface-muted-body">
                  <th className="text-semibold p-2-5x4">Feature / Limit</th>
                  {plans.map((p) => (
                    <th key={p.id} className="text-semibold p-2-5x4 text-strong-2">
                      {p.name} ({formatINR(p.monthlyPrice)}/mo)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divided-list">
                <tr>
                  <td className="medium text-body-2 p-2x4">Agent Capacity</td>
                  {plans.map((p) => <td key={p.id} className="text-semibold p-2x4">{p.maxAgents}</td>)}
                </tr>
                <tr>
                  <td className="medium text-body-2 p-2x4">Monthly Ticket Limit</td>
                  {plans.map((p) => <td key={p.id} className="text-semibold p-2x4">{p.maxTicketsPerMonth}/mo</td>)}
                </tr>
                <tr>
                  <td className="medium text-body-2 p-2x4">Departments / Queues</td>
                  {plans.map((p) => <td key={p.id} className="text-semibold p-2x4">{p.maxDepartments} / {p.maxQueues}</td>)}
                </tr>
                <tr>
                  <td className="medium text-body-2 p-2x4">SLA Features</td>
                  {plans.map((p) => (
                    <td key={p.id} className="p-2x4">
                      {(p.enabledModules || []).includes('SLA Escalations & Alerts') ? (
                        <Badge tone="emerald">Included</Badge>
                      ) : (
                        <Badge tone="slate">Basic</Badge>
                      )}
                    </td>
                  ))}
                </tr>
                {COMPARE_MODULES.map((mod) => (
                  <tr key={mod}>
                    <td className="medium text-body-2 p-2x4">{mod}</td>
                    {plans.map((p) => (
                      <td key={p.id} className="p-2x4">
                        {(p.enabledModules || []).includes(mod) ? (
                          <span className="text-semibold text-success-700">Included</span>
                        ) : (
                          <span className="text-faint">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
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
                  <button
                    type="button"
                    disabled
                    className="text-small text-faint text-semibold full-width rounded-3 subscription-active-plan-button"
                  >
                    Active Plan
                  </button>
                ) : isUpgrade ? (
                  <button
                    type="button"
                    onClick={() => openCompareModal(p)}
                    className="inline-row text-small gap-1-5 text-semibold full-width subscription-open-compare-modal-button"
                  >
                    <ArrowUp className="icon-sm" />
                    Upgrade to {p.name}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCompareModal(p)}
                    className="subscription-open-compare-modal-button-2"
                  >
                    <ArrowDown className="icon-sm" />
                    Downgrade to {p.name}
                  </button>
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
            <table className="text-small data-table">
              <thead>
                <tr className="text-muted border-bottom-light bg-surface-muted-70">
                  <th className="text-semibold p-3x5">Invoice / Ref #</th>
                  <th className="text-semibold data-cell-compact">Plan</th>
                  <th className="text-semibold data-cell-compact">Type</th>
                  <th className="text-semibold data-cell-compact">Cycle</th>
                  <th className="text-semibold data-cell-compact">Amount</th>
                  <th className="text-semibold data-cell-compact">Date</th>
                  <th className="text-semibold p-3x5">Status</th>
                  <th className="text-right text-semibold p-3x5">Action</th>
                </tr>
              </thead>
              <tbody className="divided-list">
                {historyRows.map((row, idx) => (
                  <tr key={`${row.id}-${idx}`} className="subscription-id-table-row">
                    <td className="mono-bold text-strong-2 data-cell-wide">{row.id}</td>
                    <td className="data-cell">
                      <Badge tone="emerald">{row.plan}</Badge>
                    </td>
                    <td className="data-cell-secondary">{row.type}</td>
                    <td className="data-cell-body">{row.cycle}</td>
                    <td className="text-semibold data-cell text-strong-2">
                      {formatINR(row.amount)}
                    </td>
                    <td className="data-cell-secondary">{row.date}</td>
                    <td className="data-cell-wide">
                      <Badge tone={row.tone}>{row.status}</Badge>
                    </td>
                    <td className="text-right nowrap data-cell-wide">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
        <form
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
        </form>

        {integrationRequests.filter((r) => r.tenantId === tenant?.id).length > 0 && (
          <div className="rounded-3-border table-scroll">
            <table className="text-small data-table">
              <thead>
                <tr className="border-bottom text-muted bg-surface-muted">
                  <th className="text-semibold p-2-5x4">Requested Integration</th>
                  <th className="text-semibold p-2-5x4">Submission Date</th>
                  <th className="text-semibold p-2-5x4">Approval Status</th>
                  <th className="text-semibold p-2-5x4">Admin Remarks</th>
                </tr>
              </thead>
              <tbody className="divided-list">
                {integrationRequests
                  .filter((r) => r.tenantId === tenant?.id)
                  .map((r) => (
                    <tr key={r.id}>
                      <td className="text-semibold p-2-5x4 text-strong-2">{r.integrationName}</td>
                      <td className="text-secondary p-2-5x4">
                        {formatDate(r.createdAt || r.submittedAt || new Date().toISOString())}
                      </td>
                      <td className="p-2-5x4">
                        <Badge
                          tone={
                            r.status === 'approved' ? 'emerald' : r.status === 'rejected' ? 'rose' : 'amber'
                          }
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="text-secondary p-2-5x4">
                        {r.adminRemarks || r.notes || 'Pending Super Admin review'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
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
      <Modal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        title="Submit 14-Day Trial Feedback"
      >
        <form onSubmit={handleFeedbackSubmit} className="stack-md">
          {feedbackError && (
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{feedbackError}</div>
          )}
          <Select
            label="Rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            options={[
              { value: '5', label: '5 — Excellent' },
              { value: '4', label: '4 — Good' },
              { value: '3', label: '3 — Average' },
              { value: '2', label: '2 — Needs Improvement' },
              { value: '1', label: '1 — Poor' },
            ]}
          />
          <Textarea
            label="Your Feedback"
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Share your experience with ASKEVA Ticketing Tool..."
            rows={3}
            required
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setFeedbackOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Submit Feedback
            </Button>
          </div>
        </form>
      </Modal>

      {/* Step 1: Plan Comparison Modal (Image 3 style — Pay button removed, Request Plan added) */}
      <Modal
        open={Boolean(comparePlan)}
        onClose={() => setComparePlan(null)}
        title={
          <span className="inline-row-wide">
            <Rocket className="icon-md text-28a735" />
            <span>
              {comparePlan && comparePlan.monthlyPrice < (currentPlan?.monthlyPrice || 0) && !trial.isTrial
                ? 'Downgrade Plan'
                : 'Upgrade Plan'}
              : {trial.isTrial ? '14-Day Trial' : currentPlan?.name || tenant.plan} &rarr;{' '}
              {comparePlan?.name}
            </span>
          </span>
        }
        size="lg"
      >
        {comparePlan && (
          <div className="stack-md">
            <div>
              <div className="text-small text-semibold text-body-2 mb-2">Billing Cycle</div>
              <div className="half-grid-tight">
                <button
                  type="button"
                  onClick={() => setCompareCycle('Monthly')}
                  className={cn(
                    'text-small text-semibold clickable rounded-3 smooth subscription-compare-cycle-button',
                    compareCycle === 'Monthly'
                      ? 'text-28a735 border-28a735 subscription-compare-cycle-button-monthly'
                      : 'border-border bg-surface-body'
                  )}
                >
                  Monthly ({formatINR(comparePlan.monthlyPrice)}/mo)
                </button>
                <button
                  type="button"
                  onClick={() => setCompareCycle('Annual')}
                  className={cn(
                    'text-small text-semibold clickable rounded-3 smooth subscription-compare-cycle-button',
                    compareCycle === 'Annual'
                      ? 'text-28a735 border-28a735 subscription-compare-cycle-button-monthly'
                      : 'border-border bg-surface-body'
                  )}
                >
                  Annual ({formatINR(comparePlan.annualPrice)}/yr — Save ~16%)
                </button>
              </div>
            </div>

            <div className="rounded-3-border overflow-hidden">
              <table className="text-small data-table">
                <thead>
                  <tr className="border-bottom text-body-2 subscription-entitlement-limit-table-row">
                    <th className="text-semibold p-2-5x4">Entitlement / Limit</th>
                    <th className="text-semibold p-2-5x4">
                      Current ({trial.isTrial ? 'Trial' : currentPlan?.name})
                    </th>
                    <th className="text-28a735 text-semibold p-2-5x4">
                      New ({comparePlan.name})
                    </th>
                  </tr>
                </thead>
                <tbody className="divided-list">
                  <tr>
                    <td className="medium p-2-5x4 text-title">Support Agents</td>
                    <td className="text-muted p-2-5x4">{maxAgents}</td>
                    <td className="text-semibold p-2-5x4 text-strong-2">{comparePlan.maxAgents}</td>
                  </tr>
                  <tr>
                    <td className="medium p-2-5x4 text-title">Monthly Tickets</td>
                    <td className="text-muted p-2-5x4">{maxTickets}</td>
                    <td className="text-semibold p-2-5x4 text-strong-2">
                      {comparePlan.maxTicketsPerMonth}
                    </td>
                  </tr>
                  <tr>
                    <td className="medium p-2-5x4 text-title">Departments &amp; Queues</td>
                    <td className="text-muted p-2-5x4">
                      {maxDepartments} / {maxQueues}
                    </td>
                    <td className="text-semibold p-2-5x4 text-strong-2">
                      {comparePlan.maxDepartments} / {comparePlan.maxQueues}
                    </td>
                  </tr>
                  <tr>
                    <td className="medium p-2-5x4 text-title">Messages / mo</td>
                    <td className="text-muted p-2-5x4">{maxMessages}</td>
                    <td className="text-semibold p-2-5x4 text-strong-2">
                      {comparePlan.maxMessagesPerMonth}
                    </td>
                  </tr>
                  {COMPARE_MODULES.map((mod) => {
                    const hasCurr = (entitlement.enabledModules || []).includes(mod)
                    const hasNext = (comparePlan.enabledModules || []).includes(mod)
                    return (
                      <tr key={mod}>
                        <td className="medium p-2-5x4 text-title">{mod}</td>
                        <td className="text-muted p-2-5x4">
                          {hasCurr ? 'Enabled' : 'Disabled'}
                        </td>
                        <td
                          className={cn(
                            'text-semibold p-2-5x4',
                            hasNext ? 'text-28a735' : 'text-faint'
                          )}
                        >
                          {hasNext ? 'Enabled' : 'Disabled'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="row text-small between rounded-3 data-cell-compact subscription-name-panel-2">
              <span className="text-semibold-title">
                {comparePlan.name} ({compareCycle}) price
              </span>
              <span className="text-large text-28a735 bold">
                {formatINR(
                  compareCycle === 'Annual' ? comparePlan.annualPrice : comparePlan.monthlyPrice
                )}
              </span>
            </div>

            <div className="justify-end flex-gap-2 pt-2-border-top-light">
              <Button variant="secondary" type="button" onClick={() => setComparePlan(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="button" onClick={proceedToRequestPlan}>
                Request Plan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Step 2: Request Plan Change Modal (Image 4) */}
      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request Plan Change"
        description="Your plan change request will be reviewed by ASKEVA Super Admin before activation."
      >
        <form onSubmit={handlePlanRequestSubmit} className="stack-md">
          {reqError && (
            <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{reqError}</div>
          )}
          <div className="grid-1 gap-3 form-grid">
            <Select
              label="Select Plan"
              value={reqPlanId}
              onChange={(e) => setReqPlanId(e.target.value)}
              options={plans.map((p) => ({
                value: p.id,
                label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)`,
              }))}
            />
            <Select
              label="Billing Cycle"
              value={reqCycle}
              onChange={(e) => setReqCycle(e.target.value)}
              options={[
                { value: 'Monthly', label: 'Monthly' },
                { value: 'Annual', label: 'Annual' },
              ]}
            />
          </div>
          <Textarea
            label="Notes (Optional)"
            value={reqNotes}
            onChange={(e) => setReqNotes(e.target.value)}
            rows={2}
          />
          <div className="justify-end flex-gap-2">
            <Button variant="secondary" type="button" onClick={() => setRequestOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Submit for Approval
            </Button>
          </div>
        </form>
      </Modal>

      {/* View Proforma Invoice Modal (Business Owner) */}
      <Modal
        open={Boolean(viewInvoiceTarget)}
        onClose={() => setViewInvoiceTarget(null)}
        title={`Proforma Invoice — ${viewInvoiceTarget?.id || ''}`}
        description="Review the invoice sent by ASKEVA Super Admin."
      >
        {viewInvoiceTarget?.invoiceObj && (
          <div className="stack-md text-small">
            <div className="stack-xs rounded-3-border p-4-bg-surface-muted">
              <div className="between flex">
                <span className="text-muted">Organization:</span>
                <strong className="text-strong">{tenant.name}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Item / Plan:</span>
                <strong className="text-strong">
                  {viewInvoiceTarget.plan} ({viewInvoiceTarget.cycle})
                </strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Issued Date:</span>
                <strong className="text-strong">{viewInvoiceTarget.date}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Due Date:</span>
                <strong className="text-strong">
                  {formatDate(viewInvoiceTarget.invoiceObj.dueDate)}
                </strong>
              </div>
              {viewInvoiceTarget.invoiceObj.subtotal !== undefined && (
                <>
                  <div className="between pt-2-border-top flex">
                    <span className="text-muted">Subtotal:</span>
                    <span>{formatINR(viewInvoiceTarget.invoiceObj.subtotal)}</span>
                  </div>
                  <div className="between flex">
                    <span className="text-muted">
                      GST ({viewInvoiceTarget.invoiceObj.taxRate ?? 18}%):
                    </span>
                    <span>{formatINR(viewInvoiceTarget.invoiceObj.taxAmount || 0)}</span>
                  </div>
                </>
              )}
              <div className="text-body between pt-2-border-top flex">
                <strong className="text-strong">Total Amount:</strong>
                <strong className="text-28a735">{formatINR(viewInvoiceTarget.amount)}</strong>
              </div>
              {viewInvoiceTarget.invoiceObj.notes && (
                <div className="text-secondary pt-2-border-top">
                  <span className="text-faint block subscription-notes-label">Notes:</span>
                  {viewInvoiceTarget.invoiceObj.notes}
                </div>
              )}
            </div>
            <div className="justify-end flex-gap-2">
              <Button variant="secondary" type="button" onClick={() => setViewInvoiceTarget(null)}>
                Close
              </Button>
              {viewInvoiceTarget.canPay && (
                <Button
                  type="button"
                  onClick={() => {
                    const row = viewInvoiceTarget
                    setViewInvoiceTarget(null)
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
            </div>
          </div>
        )}
      </Modal>

      {/* Step 3: Approve Invoice & Upload Payment Proof Modal */}
      <Modal
        open={Boolean(proofTarget)}
        onClose={() => setProofTarget(null)}
        title="Approve Invoice & Upload Payment Proof"
        description="Confirm your invoice payment and send proof to ASKEVA Super Admin for plan activation."
      >
        {proofTarget && (
          <form onSubmit={handleProofSubmit} className="stack-md">
            {proofError && (
              <div className="text-small p-2-5 bg-danger-50 text-danger-700 rounded-2">{proofError}</div>
            )}
            <div className="stack-tight text-small rounded-3-border p-3-5 bg-surface-muted">
              <div className="between flex">
                <span className="text-muted">Invoice #:</span>
                <strong className="mono-strong">{proofTarget.invoiceId || '—'}</strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Plan:</span>
                <strong className="text-strong">
                  {proofTarget.planName} ({proofTarget.cycle})
                </strong>
              </div>
              <div className="between flex">
                <span className="text-muted">Amount Paid:</span>
                <strong className="text-28a735">{formatINR(proofTarget.amount)}</strong>
              </div>
            </div>

            <Input
              label="Transaction / UTR Reference *"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="e.g., UTR-ABC-9823410"
              required
            />

            <div>
              <label className="text-small block text-semibold mb-1-5-body">
                Payment Proof File (PNG, JPG, WEBP, or PDF · Max 5 MB)
              </label>
              {proofImageUrl ? (
                <div className="row rounded-3-border between gap-3 p-3-bg-surface-muted">
                  <div className="row-lg-shrink">
                    {proofName.toLowerCase().endsWith('.pdf') ? (
                      <div className="row rounded-2-border keep-size bg-surface justify-center subscription-icon-box">
                        <FileText className="icon-lg text-danger-600" />
                      </div>
                    ) : (
                      <img
                        src={proofImageUrl}
                        alt="Payment proof"
                        className="rounded-2-border keep-size fit-cover subscription-image"
                      />
                    )}
                    <div className="can-shrink">
                      <div className="text-small ellipsis text-semibold text-strong-2">{proofName}</div>
                      <div className="text-11px text-success-700">
                        Validated &amp; ready ({proofFileSizeKb} KB)
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProofName('')
                      setProofImageUrl('')
                      setProofFileSizeKb(0)
                    }}
                    aria-label="Remove payment proof"
                    className="p-1-5-rounded-2 delete-button hover-bg-danger-50"
                  >
                    <X className="icon-md" />
                  </button>
                </div>
              ) : (
                <label className="row text-small border-secondary text-semibold clickable subscription-upload-payment-proof-field-label">
                  <Upload className="icon-md" />
                  <span>Upload Payment Proof (PNG, JPG, WEBP, PDF · Max 5 MB)</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="is-hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      setProofError('')
                      const allowed = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
                      if (!allowed.includes(file.type)) {
                        setProofError('Invalid file format. Please upload PNG, JPG, WEBP, or PDF.')
                        return
                      }
                      if (file.size > 5 * 1024 * 1024) {
                        setProofError('File exceeds 5 MB maximum upload size.')
                        return
                      }
                      setProofName(file.name)
                      setProofFileSizeKb(Math.max(1, Math.round(file.size / 1024)))
                      const reader = new FileReader()
                      reader.onload = () => setProofImageUrl(String(reader.result || ''))
                      reader.readAsDataURL(file)
                    }}
                  />
                </label>
              )}
            </div>

            <div className="justify-end flex-gap-2 pt-2-border-top-light">
              <Button variant="secondary" type="button" onClick={() => setProofTarget(null)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit">
                Approve, Pay &amp; Send Proof
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
