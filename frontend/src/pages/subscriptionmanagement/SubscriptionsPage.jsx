import { useMemo, useState } from 'react'
import { ArrowLeftRight, CalendarClock, CheckCircle2, History, MessageSquare, MoreVertical, Power, Ticket, XCircle } from 'lucide-react'
import { Badge, Button, Dropdown, PlanBadge, Table, UsageLine } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { assignTenantPlan } from '@/redux/slices/platformSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { getAccountStatus, getPlanClosure, getTrialStatus } from '@/services/tenantService'
import { isTrialAccount } from '@/utils/entities/planHistory'
import { getBusinessUsage, getUsageStatus } from '@/utils/entities/businessUsage'
import { SubscriptionHistoryTab } from '@/components/tabs/SubscriptionHistoryTab'
import { SuspendBusinessModal } from '@/components/modals/companymanagement/SuspendBusinessModal'
import { ChangeSubscriptionModal } from '@/components/modals/subscriptionmanagement/ChangeSubscriptionModal'

export default function SubscriptionsPage() {
  const dispatch = useDispatch()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const users = useSelector((s) => s.users.users)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | history
  const [historySearch, setHistorySearch] = useState('')
  const [editingTenant, setEditingTenant] = useState(null)
  const [suspendTarget, setSuspendTarget] = useState(null)
  const [nextPlanId, setNextPlanId] = useState('')
  const [billingCycle, setBillingCycle] = useState('Monthly')

  const usageById = useMemo(
    () =>
      Object.fromEntries(
        tenants.map((t) => {
          const usage = getBusinessUsage(t, { plans, users, tickets, messages })
          return [t.id, { usage, status: getUsageStatus(usage) }]
        })
      ),
    [tenants, plans, users, tickets, messages]
  )

  const openChangeModal = (tenant) => {
    setEditingTenant(tenant)
    setNextPlanId(tenant.planId)
    setBillingCycle(tenant.billingCycle || 'Monthly')
  }

  const handleSave = (e, scheduleAtRenewal = false) => {
    e?.preventDefault()
    if (!editingTenant || !nextPlanId) return
    dispatch(assignTenantPlan(editingTenant.id, nextPlanId, { billingCycle, scheduleAtRenewal }))
    setEditingTenant(null)
  }

  return (
    <div className="stack-lg">
      <div>
        <h1 className="page-title">Owner Subscriptions</h1>
        <p className="text-body text-muted mt-0-5">
          Manage the plans, renewals and status of business owners
        </p>
      </div>

      <div className="row border-bottom gap-6">
        {[
          { key: 'subscriptions', label: `Owner Subscriptions (${tenants.length})` },
          { key: 'history', label: 'History' },
        ].map((tab) => (
          <Button
            key={tab.key}
            variant="plain"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'text-body text-semibold clickable smooth tab-button',
              activeTab === tab.key
                ? 'tab-current'
                : 'text-muted hover-strong tab-idle-strong'
            )}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {activeTab === 'history' ? (
        <SubscriptionHistoryTab search={historySearch} onSearch={setHistorySearch} />
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <Table
              columns={[
                {
                  key: 'owner_business',
                  label: 'Owner / Business',
                  headerClassName: 'data-cell-wide',
                  className: 'p-4x5',
                  render: (t) => (
                    <><div className="text-semibold text-strong-2">{t.name}</div>
                    <div className="text-small text-muted mt-0-5">
                      {t.ownerName} · {t.ownerEmail}
                    </div></>
                  ),
                },
                {
                  key: 'current_plan',
                  label: 'Current Plan',
                  headerClassName: 'data-cell-wide',
                  className: 'p-4x5',
                  render: (t) => {
                    const plan = plans.find((p) => p.id === t.planId)
                    const { isExpired } = getTrialStatus(t)
                    const isTrial = isTrialAccount(t)
                    const closure = getPlanClosure(t, plan)
                    const price = `${formatINR(plan?.monthlyPrice || 3999)}/mo · ${t.billingCycle || 'Monthly'}`
                    return (
                      <div className="row-top gap-1 column">
                      {/* A trial only borrows a plan's limits. The plan shows once it is bought */}
                      <PlanBadge name={isTrial ? 'Trial' : plan?.name || t.plan || 'Growth'} />
                      <span className="text-small text-muted nowrap">
                        {isExpired ? 'No plan chosen yet' : isTrial ? '14 days free' : price}
                      </span>
                      {closure && !closure.isOver && !t.scheduledPlanName && (
                        <span className="subscriptions-scheduled-label">
                          <CalendarClock className="icon-xs" aria-hidden="true" />
                          <span>Deactivated, works until {formatDate(closure.endDate)}</span>
                        </span>
                      )}
                      {t.scheduledPlanName && (
                        <span className="subscriptions-scheduled-label">
                          <CalendarClock className="icon-xs" aria-hidden="true" />
                          <span>
                            Moves to <strong>{t.scheduledPlanName}</strong> on{' '}
                            {formatDate(t.scheduledDate || t.renewalDate)}
                          </span>
                        </span>
                      )}
                    </div>
                    )
                  },
                },
                {
                  key: 'monthly_usage',
                  label: 'Monthly Usage',
                  headerClassName: 'nowrap data-cell-wide',
                  className: 'p-4x5',
                  render: (t) => {
                    const { tickets, messages } = usageById[t.id].usage
                    return (
                      <div className="usage-lines">
                        <UsageLine icon={Ticket} tone="sky" {...tickets} />
                        <UsageLine icon={MessageSquare} tone="purple" {...messages} />
                      </div>
                    )
                  },
                },
                {
                  key: 'usage_status',
                  label: 'Usage Status',
                  headerClassName: 'nowrap data-cell-wide',
                  className: 'nowrap p-4x5',
                  render: (t) => {
                    const { label, tone, percentText } = usageById[t.id].status
                    return (
                      <>
                        <Badge tone={tone} dot>{label}</Badge>
                        <div className="text-11px text-muted mt-0-5">{percentText} used</div>
                      </>
                    )
                  },
                },
                {
                  key: 'subscription_state',
                  label: 'Subscription State',
                  headerClassName: 'data-cell-wide',
                  className: 'nowrap p-4x5',
                  render: (t) => {
                    const trial = getTrialStatus(t)
                    // Current Plan already says "Trial", so this only says if the account is running
                    const { label, tone } = trial.isExpired
                      ? { label: 'Expired', tone: 'amber' }
                      : getAccountStatus(trial.isTrial ? { ...t, status: 'active' } : t, trial, plans.find((p) => p.id === t.planId))
                    return <Badge tone={tone} dot>{label}</Badge>
                  },
                },
                {
                  key: 'renewal',
                  label: 'Renewal',
                  headerClassName: 'data-cell-wide',
                  className: 'text-small nowrap text-secondary p-4x5',
                  render: (t) => formatDate(t.renewalDate || t.trialEndsAt),
                },
                {
                  key: 'action',
                  label: 'Action',
                  headerClassName: 'text-right data-cell-wide',
                  className: 'text-right nowrap p-4x5',
                  render: (t) => (
                    <Dropdown
                      trigger={
                        <Button
                          variant="plain"
                          className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
                        >
                          <MoreVertical className="icon-md" />
                        </Button>
                      }
                      items={[
                        {
                          label: 'Change Plan',
                          icon: <ArrowLeftRight className="icon-md" />,
                          onClick: () => openChangeModal(t),
                        },
                        {
                          label: 'View History',
                          icon: <History className="icon-md" />,
                          onClick: () => {
                            setHistorySearch(t.name)
                            setActiveTab('history')
                          },
                        },
                        {
                          label: t.status === 'suspended' ? 'Reactivate' : 'Suspend',
                          icon: <Power className="icon-md" />,
                          danger: t.status !== 'suspended',
                          onClick: () => setSuspendTarget(t),
                        },
                      ]}
                    />
                  ),
                },
              ]}
              data={tenants}
              rowKey="id"
              scroll={{ x: 'max-content' }}
              headerRowClassName="text-small-semibold-body-2 askeva-table-head"
              className="text-body"
            />
          </div>
        </div>
      )}

      <ChangeSubscriptionModal
        plans={plans}
        editingTenant={editingTenant}
        setEditingTenant={setEditingTenant}
        nextPlanId={nextPlanId}
        setNextPlanId={setNextPlanId}
        billingCycle={billingCycle}
        setBillingCycle={setBillingCycle}
        handleSave={handleSave}
      />

      <SuspendBusinessModal tenant={suspendTarget} onClose={() => setSuspendTarget(null)} />
    </div>
  )
}
