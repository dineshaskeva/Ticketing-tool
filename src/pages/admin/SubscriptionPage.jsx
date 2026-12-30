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
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { getTenantEntitlements } from '@/services/entitlementService'
import { isAgentRole, isStaffRole, normalizeRole } from '@/utils/domain/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useNotificationStore } from '@/store/notificationStore'
import { DEFAULT_INTEGRATIONS, usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const COMPARE_MODULES = [
  'Kanban Board',
  'SLA Escalations & Alerts',
  'Manager L2-to-L1 Escalation Approvals',
  'Email & WhatsApp Routing',
  'API & Webhooks',
  'Custom Branding',
]

export default function SubscriptionPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const invoices = usePlatformStore((s) => s.invoices) || []
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests) || []
  const paymentVerifications = usePlatformStore((s) => s.paymentVerifications) || []
  const trialFeedbacks = usePlatformStore((s) => s.trialFeedbacks) || []
  const integrations = usePlatformStore((s) => s.integrations) || DEFAULT_INTEGRATIONS
  const submitTrialFeedback = usePlatformStore((s) => s.submitTrialFeedback)
  const submitPlanChangeRequest = usePlatformStore((s) => s.submitPlanChangeRequest)
  const submitInvoicePaymentProof = usePlatformStore((s) => s.submitInvoicePaymentProof)
  const requestIntegrationAddon = usePlatformStore((s) => s.requestIntegrationAddon)
  const integrationRequests = usePlatformStore((s) => s.integrationRequests) || []

  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const addNotification = useNotificationStore((s) => s.addNotification)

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
  const entitlement = getTenantEntitlements(currentUser?.companyId)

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
    () => (currentUser?.companyId ? getTicketSettings(currentUser.companyId) : {}),
    [getTicketSettings, currentUser?.companyId]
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
      addNotification({
        companyId: tenant.id,
        category: 'Subscription',
        title: `Trial expires in ${trial.daysRemaining} day(s)`,
        message: `Automated ${matched}-day trial expiry reminder dispatched via In-App, Email, and WhatsApp.`,
      })
    } catch {
      // ignore
    }
  }, [tenant, trial.isTrial, trial.isExpired, trial.daysRemaining, addNotification])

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
    const res = submitTrialFeedback({
      tenantId: tenant.id,
      submittedBy: currentUser.name,
      rating,
      feedback: feedbackText,
    })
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
    const res = submitPlanChangeRequest({
      tenantId: tenant.id,
      requestedPlanId: reqPlanId,
      cycle: reqCycle,
      notes: reqNotes,
      submittedBy: currentUser.name,
    })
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
    const res = submitInvoicePaymentProof({
      requestId: proofTarget.requestId,
      invoiceId: proofTarget.invoiceId,
      tenantId: tenant.id,
      transactionRef: txRef,
      proofName,
      proofImageUrl,
      submittedBy: currentUser.name,
    })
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
    <div className="space-y-6 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Subscription &amp; Billing</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View your active plan, live resource usage, compare plans, and request upgrades.
          </p>
        </div>
        {trial.isTrial && (
          <Button
            variant="secondary"
            leftIcon={<MessageSquareQuote className="w-4 h-4" />}
            onClick={() => setFeedbackOpen(true)}
          >
            Submit Trial Feedback
          </Button>
        )}
      </div>

      

      {/* Row 1: Current Active Plan + Live Resource & Entitlement Usage (Image 1) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">Current Active Plan</span>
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
              <div className="text-2xl font-bold text-[#28a735]">
                {trial.isTrial
                  ? '14-Day Free Trial'
                  : `${currentPlan?.name || tenant.plan} Plan — ${formatINR(
                      currentPlan?.monthlyPrice || 0
                    )}`}
                {!trial.isTrial && (
                  <span className="text-sm font-normal text-slate-500"> / month</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {trial.isTrial
                  ? 'Full access to trial-eligible ticketing features'
                  : currentPlan?.tagline || 'Active organization subscription'}
              </p>
              <div className="text-xs text-slate-600 mt-2">
                Cycle: <strong className="text-slate-800">Monthly</strong> · Period Start:{' '}
                <strong className="text-slate-800">
                  {formatDate(tenant.subscriptionStartedAt || tenant.trialStartedAt || tenant.joinedAt)}
                </strong>{' '}
                · Next Renewal:{' '}
                <strong className="text-slate-800">
                  {formatDate(tenant.renewalDate || trial.trialEndsAt)}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 pt-2">
              {activeFeatures.map((feat) => (
                <div key={feat} className="flex items-center gap-2 text-xs text-slate-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#28a735] shrink-0" />
                  <span>{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="text-sm font-bold text-slate-900">
            Live Resource &amp; Entitlement Usage
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {usageMeters.map((m) => {
              const pct = Math.min(100, Math.round((m.used / Math.max(1, m.limit)) * 100))
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-medium">{m.label}</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {m.used} / {m.limit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#28a735]"
                        style={{ width: `${Math.max(m.used > 0 ? 4 : 0, pct)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums w-8 text-right">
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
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
          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-2.5 px-4 font-semibold">Feature / Limit</th>
                  {plans.map((p) => (
                    <th key={p.id} className="py-2.5 px-4 font-semibold text-slate-900">
                      {p.name} ({formatINR(p.monthlyPrice)}/mo)
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 px-4 font-medium text-slate-700">Agent Capacity</td>
                  {plans.map((p) => <td key={p.id} className="py-2 px-4 font-semibold">{p.maxAgents}</td>)}
                </tr>
                <tr>
                  <td className="py-2 px-4 font-medium text-slate-700">Monthly Ticket Limit</td>
                  {plans.map((p) => <td key={p.id} className="py-2 px-4 font-semibold">{p.maxTicketsPerMonth}/mo</td>)}
                </tr>
                <tr>
                  <td className="py-2 px-4 font-medium text-slate-700">Departments / Queues</td>
                  {plans.map((p) => <td key={p.id} className="py-2 px-4 font-semibold">{p.maxDepartments} / {p.maxQueues}</td>)}
                </tr>
                <tr>
                  <td className="py-2 px-4 font-medium text-slate-700">SLA Features</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-2 px-4">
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
                    <td className="py-2 px-4 font-medium text-slate-700">{mod}</td>
                    {plans.map((p) => (
                      <td key={p.id} className="py-2 px-4">
                        {(p.enabledModules || []).includes(mod) ? (
                          <span className="text-emerald-700 font-semibold">Included</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((p) => {
            const isCurrent = !trial.isTrial && p.id === currentPlan?.id
            const isUpgrade = trial.isTrial || p.monthlyPrice >= (currentPlan?.monthlyPrice || 0)
            return (
              <div
                key={p.id}
                className={cn(
                  'rounded-2xl border p-5 flex flex-col justify-between gap-4 transition-colors',
                  isCurrent
                    ? 'border-[#28a735] bg-emerald-50/20 ring-1 ring-[#28a735]/30'
                    : 'border-slate-200 bg-white'
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900">{p.name}</h3>
                    {isCurrent && <Badge tone="emerald">Current</Badge>}
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {formatINR(p.monthlyPrice)}
                    <span className="text-xs font-normal text-slate-500"> /mo</span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <div>
                      Agents: <strong className="text-slate-900">{p.maxAgents}</strong>
                    </div>
                    <div>
                      Departments: <strong className="text-slate-900">{p.maxDepartments}</strong>
                    </div>
                    <div>
                      Queues: <strong className="text-slate-900">{p.maxQueues}</strong>
                    </div>
                    <div>
                      Tickets: <strong className="text-slate-900">{p.maxTicketsPerMonth}/mo</strong>
                    </div>
                    <div>
                      Messages: <strong className="text-slate-900">{p.maxMessagesPerMonth}/mo</strong>
                    </div>
                  </div>
                </div>

                {isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full h-10 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed"
                  >
                    Active Plan
                  </button>
                ) : isUpgrade ? (
                  <button
                    type="button"
                    onClick={() => openCompareModal(p)}
                    className="w-full h-10 rounded-xl bg-[#28a735] hover:bg-[#218c2c] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    Upgrade to {p.name}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openCompareModal(p)}
                    className="w-full h-10 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-rose-600 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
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
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <div className="text-sm font-bold text-slate-900">
            Plan Requests &amp; Payment Verification Status
          </div>
          <div className="space-y-3">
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
                <div key={req.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-slate-900">
                      {req.requestedPlanName} ({req.cycle}) · {formatINR(req.amount || 0)}
                    </div>
                    <span className="text-slate-500">Submitted {formatDate(req.submittedAt)}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {steps.map((label, idx) => {
                      const done = idx <= activeIdx
                      const isRejected = req.status === 'rejected' && idx === 3
                      return (
                        <div key={label} className="space-y-1">
                          <div
                            className={cn(
                              'h-1.5 rounded-full',
                              isRejected ? 'bg-rose-500' : done ? 'bg-[#28a735]' : 'bg-slate-200'
                            )}
                          />
                          <div
                            className={cn(
                              'text-[11px] font-semibold',
                              isRejected ? 'text-rose-700' : done ? 'text-slate-900' : 'text-slate-400'
                            )}
                          >
                            {label}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {(req.adminRemarks || req.notes) && (
                    <div className="text-xs text-slate-600 bg-white rounded-lg border border-slate-200 px-3 py-2">
                      <strong className="text-slate-800">Admin Remarks:</strong>{' '}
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
        <div className="bg-amber-50/80 rounded-2xl border border-amber-200 p-5 space-y-3">
          <div className="text-sm font-bold text-amber-950">
            Invoice Received from Super Admin — Payment &amp; Proof Required
          </div>
          <div className="space-y-2">
            {awaitingPaymentReqs.map((req) => (
              <div
                key={req.id}
                className="bg-white rounded-xl border border-amber-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    Invoice {req.invoiceId} · {req.requestedPlanName} ({req.cycle} ·{' '}
                    {formatINR(req.amount)})
                  </div>
                  <div className="text-slate-500 mt-0.5">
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold text-slate-900">
            Billing &amp; Subscription History ({historyRows.length})
          </h2>
        </div>
        {historyRows.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No billing or plan change history yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500 bg-slate-50/70">
                  <th className="py-3 px-5 font-semibold">Invoice / Ref #</th>
                  <th className="py-3 px-4 font-semibold">Plan</th>
                  <th className="py-3 px-4 font-semibold">Type</th>
                  <th className="py-3 px-4 font-semibold">Cycle</th>
                  <th className="py-3 px-4 font-semibold">Amount</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyRows.map((row, idx) => (
                  <tr key={`${row.id}-${idx}`} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-5 font-mono font-bold text-slate-900">{row.id}</td>
                    <td className="py-3.5 px-4">
                      <Badge tone="emerald">{row.plan}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{row.type}</td>
                    <td className="py-3.5 px-4 text-slate-700">{row.cycle}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {formatINR(row.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{row.date}</td>
                    <td className="py-3.5 px-5">
                      <Badge tone={row.tone}>{row.status}</Badge>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {row.invoiceObj && (
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<Eye className="w-3.5 h-3.5" />}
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
                        {!row.invoiceObj && !row.canPay && <span className="text-slate-400">—</span>}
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4">
        <div>
          <div className="text-sm font-bold text-slate-900">Integration Add-on Requests</div>
          <div className="text-xs text-slate-500">
            Request additional platform integrations for your organization.
          </div>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!tenant) return
            const res = requestIntegrationAddon({
              tenantId: tenant.id,
              integrationName: addonIntegration,
              notes: addonNotes,
              requestedBy: currentUser?.name,
            })
            if (res?.ok) setAddonNotes('')
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Select
            wrapperClassName="sm:w-64"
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
          <Button type="submit" className="shrink-0">
            Request Add-on
          </Button>
        </form>

        {integrationRequests.filter((r) => r.tenantId === tenant?.id).length > 0 && (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-4 font-semibold">Requested Integration</th>
                  <th className="py-2.5 px-4 font-semibold">Submission Date</th>
                  <th className="py-2.5 px-4 font-semibold">Approval Status</th>
                  <th className="py-2.5 px-4 font-semibold">Admin Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {integrationRequests
                  .filter((r) => r.tenantId === tenant?.id)
                  .map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">{r.integrationName}</td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {formatDate(r.createdAt || r.submittedAt || new Date().toISOString())}
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge
                          tone={
                            r.status === 'approved' ? 'emerald' : r.status === 'rejected' ? 'rose' : 'amber'
                          }
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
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
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="text-sm font-bold text-slate-900">Submitted Trial Feedback</div>
          <div className="space-y-2.5">
            {myFeedbacks.map((f) => (
              <div
                key={f.id}
                className="text-xs text-slate-700 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong>Rating {f.rating}/5</strong>
                  <div className="flex items-center gap-2">
                    <Badge tone={f.adminReply ? 'emerald' : 'amber'}>
                      {f.adminReply ? 'Reviewed' : 'Pending Review'}
                    </Badge>
                    {f.respondedAt && (
                      <span className="text-slate-500">Responded {formatDate(f.respondedAt)}</span>
                    )}
                  </div>
                </div>
                <div>{f.feedback}</div>
                {f.adminReply && (
                  <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-700">
                    <strong className="text-slate-900">Admin Reply:</strong> {f.adminReply}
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
        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          {feedbackError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{feedbackError}</div>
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
          <div className="flex justify-end gap-2">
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
          <span className="inline-flex items-center gap-2">
            <Rocket className="w-4 h-4 text-[#28a735]" />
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
          <div className="space-y-4">
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">Billing Cycle</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCompareCycle('Monthly')}
                  className={cn(
                    'h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer',
                    compareCycle === 'Monthly'
                      ? 'border-[#28a735] bg-emerald-50/50 text-[#28a735]'
                      : 'border-slate-200 bg-white text-slate-700'
                  )}
                >
                  Monthly ({formatINR(comparePlan.monthlyPrice)}/mo)
                </button>
                <button
                  type="button"
                  onClick={() => setCompareCycle('Annual')}
                  className={cn(
                    'h-10 rounded-xl border text-xs font-semibold transition-colors cursor-pointer',
                    compareCycle === 'Annual'
                      ? 'border-[#28a735] bg-emerald-50/50 text-[#28a735]'
                      : 'border-slate-200 bg-white text-slate-700'
                  )}
                >
                  Annual ({formatINR(comparePlan.annualPrice)}/yr — Save ~16%)
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-emerald-50/60 border-b border-slate-200 text-slate-700">
                    <th className="py-2.5 px-4 font-semibold">Entitlement / Limit</th>
                    <th className="py-2.5 px-4 font-semibold">
                      Current ({trial.isTrial ? 'Trial' : currentPlan?.name})
                    </th>
                    <th className="py-2.5 px-4 font-semibold text-[#28a735]">
                      New ({comparePlan.name})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-slate-800">Support Agents</td>
                    <td className="py-2.5 px-4 text-slate-500">{maxAgents}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">{comparePlan.maxAgents}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-slate-800">Monthly Tickets</td>
                    <td className="py-2.5 px-4 text-slate-500">{maxTickets}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {comparePlan.maxTicketsPerMonth}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-slate-800">Departments &amp; Queues</td>
                    <td className="py-2.5 px-4 text-slate-500">
                      {maxDepartments} / {maxQueues}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {comparePlan.maxDepartments} / {comparePlan.maxQueues}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-4 font-medium text-slate-800">Messages / mo</td>
                    <td className="py-2.5 px-4 text-slate-500">{maxMessages}</td>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {comparePlan.maxMessagesPerMonth}
                    </td>
                  </tr>
                  {COMPARE_MODULES.map((mod) => {
                    const hasCurr = (entitlement.enabledModules || []).includes(mod)
                    const hasNext = (comparePlan.enabledModules || []).includes(mod)
                    return (
                      <tr key={mod}>
                        <td className="py-2.5 px-4 font-medium text-slate-800">{mod}</td>
                        <td className="py-2.5 px-4 text-slate-500">
                          {hasCurr ? 'Enabled' : 'Disabled'}
                        </td>
                        <td
                          className={cn(
                            'py-2.5 px-4 font-semibold',
                            hasNext ? 'text-[#28a735]' : 'text-slate-400'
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

            <div className="rounded-xl bg-emerald-50/50 border border-emerald-200 px-4 py-3 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800">
                {comparePlan.name} ({compareCycle}) price
              </span>
              <span className="text-base font-bold text-[#28a735]">
                {formatINR(
                  compareCycle === 'Annual' ? comparePlan.annualPrice : comparePlan.monthlyPrice
                )}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
        <form onSubmit={handlePlanRequestSubmit} className="space-y-4">
          {reqError && (
            <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{reqError}</div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          <div className="flex justify-end gap-2">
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
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Organization:</span>
                <strong className="text-slate-900">{tenant.name}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Item / Plan:</span>
                <strong className="text-slate-900">
                  {viewInvoiceTarget.plan} ({viewInvoiceTarget.cycle})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Issued Date:</span>
                <strong className="text-slate-900">{viewInvoiceTarget.date}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Due Date:</span>
                <strong className="text-slate-900">
                  {formatDate(viewInvoiceTarget.invoiceObj.dueDate)}
                </strong>
              </div>
              {viewInvoiceTarget.invoiceObj.subtotal !== undefined && (
                <>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-500">Subtotal:</span>
                    <span>{formatINR(viewInvoiceTarget.invoiceObj.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      GST ({viewInvoiceTarget.invoiceObj.taxRate ?? 18}%):
                    </span>
                    <span>{formatINR(viewInvoiceTarget.invoiceObj.taxAmount || 0)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                <strong className="text-slate-900">Total Amount:</strong>
                <strong className="text-[#28a735]">{formatINR(viewInvoiceTarget.amount)}</strong>
              </div>
              {viewInvoiceTarget.invoiceObj.notes && (
                <div className="pt-2 border-t border-slate-200 text-slate-600">
                  <span className="text-slate-400 block mb-0.5">Notes:</span>
                  {viewInvoiceTarget.invoiceObj.notes}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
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
          <form onSubmit={handleProofSubmit} className="space-y-4">
            {proofError && (
              <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{proofError}</div>
            )}
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice #:</span>
                <strong className="font-mono text-slate-900">{proofTarget.invoiceId || '—'}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Plan:</span>
                <strong className="text-slate-900">
                  {proofTarget.planName} ({proofTarget.cycle})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Paid:</span>
                <strong className="text-[#28a735]">{formatINR(proofTarget.amount)}</strong>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Payment Proof File (PNG, JPG, WEBP, or PDF · Max 5 MB)
              </label>
              {proofImageUrl ? (
                <div className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3 bg-slate-50">
                  <div className="flex items-center gap-3 min-w-0">
                    {proofName.toLowerCase().endsWith('.pdf') ? (
                      <div className="w-12 h-12 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5 text-rose-600" />
                      </div>
                    ) : (
                      <img
                        src={proofImageUrl}
                        alt="Payment proof"
                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{proofName}</div>
                      <div className="text-[11px] text-emerald-700">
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
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 h-12 rounded-xl border border-dashed border-brand-400 bg-brand-50/30 hover:bg-brand-50/60 text-xs font-semibold text-brand-700 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>Upload Payment Proof (PNG, JPG, WEBP, PDF · Max 5 MB)</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    className="hidden"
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

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
