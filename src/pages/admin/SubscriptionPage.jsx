import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MessageSquareQuote,
  Ticket,
  Users,
} from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { getTrialStatus } from '@/services/tenantService'
import { useAuthStore } from '@/store/authStore'
import { DEFAULT_INTEGRATIONS, usePlatformStore } from '@/store/platformStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { formatDate, formatINR } from '@/utils/formatters'

export default function SubscriptionPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const subscriptionRequests = usePlatformStore((s) => s.subscriptionRequests)
  const paymentVerifications = usePlatformStore((s) => s.paymentVerifications)
  const trialFeedbacks = usePlatformStore((s) => s.trialFeedbacks)
  const submitTrialFeedback = usePlatformStore((s) => s.submitTrialFeedback)
  const submitPlanChangeRequest = usePlatformStore((s) => s.submitPlanChangeRequest)
  const requestIntegrationAddon = usePlatformStore((s) => s.requestIntegrationAddon)
  const integrationRequests = usePlatformStore((s) => s.integrationRequests) || []

  const [addonIntegration, setAddonIntegration] = useState(DEFAULT_INTEGRATIONS[0]?.name || 'Gmail')
  const [addonNotes, setAddonNotes] = useState('')

  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)

  const tenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.companyId) || null,
    [tenants, currentUser?.companyId]
  )

  const currentPlan = useMemo(
    () => plans.find((p) => p.id === tenant?.planId) || plans[1] || plans[0],
    [plans, tenant?.planId]
  )

  const trial = getTrialStatus(tenant)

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

  const companyTicketCount = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId).length,
    [tickets, currentUser?.companyId]
  )

  const myRequests = useMemo(
    () => (subscriptionRequests || []).filter((r) => r.tenantId === currentUser?.companyId),
    [subscriptionRequests, currentUser?.companyId]
  )

  const myPayments = useMemo(
    () => (paymentVerifications || []).filter((p) => p.tenantId === currentUser?.companyId),
    [paymentVerifications, currentUser?.companyId]
  )

  const myFeedbacks = useMemo(
    () => (trialFeedbacks || []).filter((f) => f.tenantId === currentUser?.companyId),
    [trialFeedbacks, currentUser?.companyId]
  )

  // Modals
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [rating, setRating] = useState('5')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackError, setFeedbackError] = useState('')

  const [requestOpen, setRequestOpen] = useState(false)
  const [reqPlanId, setReqPlanId] = useState(currentPlan?.id || 'plan-growth')
  const [reqCycle, setReqCycle] = useState('Monthly')
  const [txRef, setTxRef] = useState('')
  const [proofName, setProofName] = useState('')
  const [reqNotes, setReqNotes] = useState('')
  const [reqError, setReqError] = useState('')

  if (!tenant) return null

  const maxAgents = currentPlan?.maxAgents || tenant.maxAgents || 15
  const maxTickets = currentPlan?.maxTicketsPerMonth || tenant.maxTicketsPerMonth || 1000
  const agentPct = Math.min(100, Math.round((activeAgents / Math.max(1, maxAgents)) * 100))
  const ticketPct = Math.min(100, Math.round((companyTicketCount / Math.max(1, maxTickets)) * 100))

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
      transactionRef: txRef,
      proofName,
      notes: reqNotes,
      submittedBy: currentUser.name,
    })
    if (!res.ok) {
      setReqError(res.error)
      return
    }
    setTxRef('')
    setProofName('')
    setReqNotes('')
    setRequestOpen(false)
  }

  return (
    <div className="space-y-6 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Subscription &amp; 14-Day Trial</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Manage your trial status, submit feedback, and request a plan upgrade with payment proof.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {trial.isTrial && (
            <Button
              variant="secondary"
              leftIcon={<MessageSquareQuote className="w-4 h-4" />}
              onClick={() => setFeedbackOpen(true)}
            >
              Submit Trial Feedback
            </Button>
          )}
          <Button
            leftIcon={<ArrowUpRight className="w-4 h-4" />}
            onClick={() => {
              setReqPlanId(currentPlan?.id || plans[1]?.id || '')
              setReqError('')
              setRequestOpen(true)
            }}
          >
            Request Plan Change &amp; Submit Payment
          </Button>
        </div>
      </div>

      {/* Trial Countdown / Expiry Banner */}
      {trial.isTrial && (
        <div
          className={`rounded-xl border px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
            trial.isExpired
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : trial.daysRemaining <= 3
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {trial.isExpired ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-sky-600 shrink-0" />
            )}
            <div>
              <strong>
                {trial.isExpired
                  ? 'Your 14-Day Free Trial has expired.'
                  : `${trial.daysRemaining} day(s) remaining in your 14-Day Free Trial.`}
              </strong>{' '}
              Trial window: {formatDate(tenant.trialStartedAt || tenant.joinedAt)} &rarr;{' '}
              {formatDate(trial.trialEndsAt)}. Full trial-eligible features are unlocked during your trial.
            </div>
          </div>
          <Badge tone={trial.isExpired ? 'rose' : 'sky'}>
            {trial.isExpired ? 'Expired' : `${trial.daysRemaining}d left`}
          </Badge>
        </div>
      )}

      {/* Current Plan Summary */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900">
                  {currentPlan?.name || tenant.plan} Plan
                </h2>
                <Badge tone={tenant.status === 'active' ? 'emerald' : trial.isTrial ? 'sky' : 'rose'} dot>
                  {trial.isTrial ? '14-Day Trial' : tenant.status === 'active' ? 'Active' : 'Suspended'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Organization: <strong className="text-slate-700">{tenant.name}</strong> · Next Renewal/Due:{' '}
                <strong className="text-slate-700">{formatDate(tenant.renewalDate)}</strong>
              </p>
            </div>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span>Started {formatDate(tenant.subscriptionStartedAt || tenant.trialStartedAt || tenant.joinedAt)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-brand-600" /> Active Support Agents</span>
              <span>{activeAgents} / {maxAgents}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full rounded-full bg-[#28a735]" style={{ width: `${Math.max(4, agentPct)}%` }} />
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5"><Ticket className="w-3.5 h-3.5 text-brand-600" /> Monthly Ticket Usage</span>
              <span>{companyTicketCount} / {maxTickets}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div className="h-full rounded-full bg-[#28a735]" style={{ width: `${Math.max(4, ticketPct)}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* 3 Available Plans */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Available ASKEVA Plans</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.slice(0, 3).map((p) => {
            const isCurrent = p.id === currentPlan?.id
            return (
              <div
                key={p.id}
                className={`bg-white rounded-xl border p-5 space-y-3 ${
                  isCurrent ? 'border-brand-500 ring-1 ring-brand-500/30' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900">{p.name}</h3>
                  {isCurrent && <Badge tone="emerald">Current</Badge>}
                </div>
                <div className="text-xl font-bold text-slate-900">
                  {formatINR(p.monthlyPrice)}<span className="text-xs font-normal text-slate-500">/mo</span>
                </div>
                <div className="text-xs text-slate-500">{p.tagline}</div>
                <div className="text-xs text-slate-700 space-y-1 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Up to {p.maxAgents} agents</div>
                  <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {p.maxTicketsPerMonth} tickets/month</div>
                  <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {(p.enabledModules || []).length} enabled modules</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Request & Payment Verification Status */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Plan Requests &amp; Payment Verification Status</h2>
            <p className="text-xs text-slate-500">Only ASKEVA Super Admin can approve and activate plan changes</p>
          </div>
        </div>
        {myRequests.length === 0 && myPayments.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No plan change requests submitted yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {myRequests.map((req) => {
              const pay = myPayments.find((p) => p.planId === req.requestedPlanId)
              return (
                <div key={req.id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {req.requestType}: {req.requestedPlanName} ({req.cycle} · {formatINR(req.amount)})
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Submitted {formatDate(req.submittedAt)}
                      {pay ? ` · Ref: ${pay.transactionRef}` : ''}
                    </div>
                    {req.rejectionReason && (
                      <div className="text-rose-600 mt-1">Rejection reason: {req.rejectionReason}</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={req.status === 'approved' ? 'emerald' : req.status === 'rejected' ? 'rose' : 'amber'}>
                      Approval: {req.status}
                    </Badge>
                    {pay && (
                      <Badge tone={pay.status === 'approved' ? 'emerald' : pay.status === 'rejected' ? 'rose' : 'amber'}>
                        Payment: {pay.status}
                      </Badge>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Integration Add-on Requests */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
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
            options={DEFAULT_INTEGRATIONS.map((i) => ({ value: i.name, label: i.name }))}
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
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
            {integrationRequests
              .filter((r) => r.tenantId === tenant?.id)
              .map((r) => (
                <div key={r.id} className="px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-slate-900">{r.integrationName}</span>
                    {r.notes && <span className="text-slate-500"> · {r.notes}</span>}
                  </div>
                  <Badge
                    tone={
                      r.status === 'approved' ? 'emerald' : r.status === 'rejected' ? 'rose' : 'amber'
                    }
                  >
                    {r.status}
                  </Badge>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Trial Feedback History */}
      {myFeedbacks.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-2">
          <div className="text-sm font-bold text-slate-900">Submitted Trial Feedback</div>
          {myFeedbacks.map((f) => (
            <div key={f.id} className="text-xs text-slate-700 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <strong>Rating {f.rating}/5:</strong> {f.feedback}
            </div>
          ))}
        </div>
      )}

      {/* Submit Trial Feedback Modal */}
      <Modal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} title="Submit 14-Day Trial Feedback">
        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          {feedbackError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{feedbackError}</div>}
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
            <Button variant="secondary" type="button" onClick={() => setFeedbackOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit Feedback</Button>
          </div>
        </form>
      </Modal>

      {/* Request Plan Change + Payment Proof Modal */}
      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request Plan Change & Submit Payment Proof"
        description="Your request and payment reference will be verified by ASKEVA Super Admin before activation."
      >
        <form onSubmit={handlePlanRequestSubmit} className="space-y-4">
          {reqError && <div className="p-2.5 rounded-lg bg-rose-50 text-xs text-rose-700">{reqError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Select Plan"
              value={reqPlanId}
              onChange={(e) => setReqPlanId(e.target.value)}
              options={plans.slice(0, 3).map((p) => ({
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
          <Input
            label="Transaction / UTR Reference"
            value={txRef}
            onChange={(e) => setTxRef(e.target.value)}
            placeholder="e.g., UTR-ABC-9823410"
            required
          />
          <Input
            label="Payment Proof File Name"
            value={proofName}
            onChange={(e) => setProofName(e.target.value)}
            placeholder="e.g., payment-receipt.png"
          />
          <Textarea
            label="Notes (Optional)"
            value={reqNotes}
            onChange={(e) => setReqNotes(e.target.value)}
            rows={2}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRequestOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit for Approval</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
