import { useMemo, useState } from 'react'
import { ArrowUpRight, Calendar, CheckCircle2, CreditCard, ShieldCheck, Ticket, Users } from 'lucide-react'
import { Badge, Button, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { formatDate } from '@/utils/formatters'

const PLAN_FEATURES = {
  Basic: [
    'Up to 5 active support agents',
    'Up to 200 tickets per month',
    'Web & Email support channels',
    'Standard SLA timers (4h / 24h / 48h)',
  ],
  Pro: [
    'Up to 10 active support agents',
    'Up to 500 tickets per month',
    'Web, Phone, WhatsApp & Email channels',
    'Automated SLA at-risk escalations',
    'Atlassian Jira Cloud integration',
    'Role-based access & Audit Logs',
  ],
  Enterprise: [
    'Up to 25 active support agents',
    'Up to 2,000 tickets per month',
    'All omnichannel integrations & Webhooks',
    'Custom SLA escalation policies',
    'Dedicated Jira Cloud sync & Code Approvals',
    '24/7 Priority AskEva Success Engineer',
  ],
}

export default function SubscriptionPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companies = useUserStore((s) => s.companies)
  const users = useUserStore((s) => s.users)
  const tickets = useTicketStore((s) => s.tickets)
  const addToast = useToastStore((s) => s.addToast)

  const [upgradeOpen, setUpgradeOpen] = useState(false)
  const [targetPlan, setTargetPlan] = useState('Enterprise')
  const [notes, setNotes] = useState('')

  const company = useMemo(
    () => companies.find((c) => c.id === currentUser?.companyId) || null,
    [companies, currentUser?.companyId]
  )

  const activeAgents = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          u.role === 'agent' &&
          u.status === 'active'
      ).length,
    [users, currentUser?.companyId]
  )

  const companyTicketCount = useMemo(
    () => tickets.filter((t) => t.companyId === currentUser?.companyId).length,
    [tickets, currentUser?.companyId]
  )

  if (!company) return null

  const features = PLAN_FEATURES[company.plan] || PLAN_FEATURES.Pro
  const agentPct = Math.min(100, Math.round((activeAgents / company.maxAgents) * 100))
  const ticketPct = Math.min(100, Math.round((companyTicketCount / company.maxTickets) * 100))

  const handleSubmitUpgrade = (e) => {
    e.preventDefault()
    setUpgradeOpen(false)
    setNotes('')
    addToast({
      title: 'Upgrade request submitted',
      message: `Your AskEva account team will reach out regarding the ${targetPlan} plan.`,
      type: 'success',
    })
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Workspace Subscription</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Review your active AskEva plan tier, seat allowances, and renewal schedule.
          </p>
        </div>
        <Button
          leftIcon={<ArrowUpRight className="w-4 h-4" />}
          onClick={() => setUpgradeOpen(true)}
        >
          Contact AskEva to Upgrade
        </Button>
      </div>

      {/* Plan Summary Card (strictly NO price/invoice/payment details) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-900">{company.plan} Plan</h2>
                <Badge tone={company.status === 'active' ? 'emerald' : 'rose'} dot>
                  {company.status === 'active' ? 'Active' : 'Suspended'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Tenant: <strong className="text-slate-700">{company.name}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-slate-500 block">Renewal Date</span>
              <span className="font-semibold text-slate-900">
                {formatDate(company.renewalDate)}
              </span>
            </div>
          </div>
        </div>

        {/* Usage Bars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-brand-600" /> Active Agents
              </span>
              <span className="font-semibold text-slate-900">
                {activeAgents} / {company.maxAgents} seats
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${agentPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">{agentPct}% of agent allowance in use</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-emerald-600" /> Monthly Ticket Volume
              </span>
              <span className="font-semibold text-slate-900">
                {companyTicketCount} / {company.maxTickets} tickets
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${Math.max(4, ticketPct)}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {company.maxTickets - companyTicketCount} remaining in current cycle
            </p>
          </div>
        </div>

        {/* Included Features */}
        <div className="space-y-3 pt-1">
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-600" /> Included in {company.plan}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {features.map((feat) => (
              <div key={feat} className="flex items-center gap-2 text-sm text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contact AskEva to Upgrade Modal */}
      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Contact AskEva to Upgrade"
        description="Tell us which tier or capacity expansion your team needs and our account team will follow up."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setUpgradeOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="upgrade-req-form">
              Send Upgrade Inquiry
            </Button>
          </>
        }
      >
        <form id="upgrade-req-form" onSubmit={handleSubmitUpgrade} className="space-y-4">
          <Select
            label="Interested Plan"
            value={targetPlan}
            onChange={(e) => setTargetPlan(e.target.value)}
            options={[
              { value: 'Pro', label: 'Pro (10 Agents, 500 Tickets/mo)' },
              { value: 'Enterprise', label: 'Enterprise (25 Agents, 2,000 Tickets/mo)' },
            ]}
          />
          <Textarea
            label="Requirements or Notes"
            placeholder="e.g., Expanding support team to 18 agents next quarter..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
          />
        </form>
      </Modal>
    </div>
  )
}
