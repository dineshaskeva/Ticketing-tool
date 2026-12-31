import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock, MoreVertical, Power, XCircle } from 'lucide-react'
import { Badge, Button, Dropdown, Table } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  assignTenantPlan,
  resolveIntegrationRequest,
  toggleTenantStatus,
} from '@/redux/slices/platformSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'
import { ChangeSubscriptionModal } from '@/components/modals/subscriptionmanagement/ChangeSubscriptionModal'

function AccountStateBadge({ status }) {
  if (status === 'trial') {
    return (
      <span className="inline-row text-small rounded-full medium bg-sky-50-sky-700 subscriptions-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="inline-row text-small rounded-full medium bg-danger-50 subscriptions-suspended-label">
        <Ban className="icon-xs" /> Suspended
      </span>
    )
  }
  return (
    <span className="inline-row text-small rounded-full medium text-success-700 subscriptions-active-label">
      <CheckCircle2 className="icon-xs" /> Active
    </span>
  )
}

export default function SubscriptionsPage() {
  const dispatch = useDispatch()
  const tenants = useSelector((s) => s.platform.tenants)
  const plans = useSelector((s) => s.platform.plans)
  const integrationRequests = useSelector((s) => s.platform.integrationRequests) || []

  const [activeTab, setActiveTab] = useState('subscriptions') // subscriptions | integrations
  const [editingTenant, setEditingTenant] = useState(null)
  const [nextPlanId, setNextPlanId] = useState('')
  const [billingCycle, setBillingCycle] = useState('Monthly')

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
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span> Plans &amp; Billing{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Owner Subscriptions</span>
        </div>
        <h1 className="page-title">Owner Subscriptions</h1>
        <p className="text-body text-muted mt-0-5">
          Manage Owner subscriptions, plan renewals, and integration add-on requests
        </p>
      </div>

      {/* Tabs (Owner Subscriptions & Integration Add-on Requests) */}
      <div className="row border-bottom gap-6">
        {[
          { key: 'subscriptions', label: `Owner Subscriptions (${tenants.length})` },
          { key: 'integrations', label: `Integration Add-on Requests (${integrationRequests.length})` },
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

      {activeTab === 'subscriptions' ? (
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
                    return (
                      <div className="row-top gap-1 column">
                      <span className="text-small nowrap text-semibold text-success-700 inline-flex subscriptions-mo-label">
                        {plan?.name || t.plan || 'Growth'} ({formatINR(plan?.monthlyPrice || 3999)}/mo · {t.billingCycle || 'Monthly'})
                      </span>
                      {t.scheduledPlanName && (
                        <span className="text-11px nowrap medium inline-flex text-warning-700 subscriptions-scheduled-label">
                          Scheduled &rarr; {t.scheduledPlanName} on {t.scheduledDate || formatDate(t.renewalDate)}
                        </span>
                      )}
                    </div>
                    )
                  },
                },
                {
                  key: 'subscription_state',
                  label: 'Subscription State',
                  headerClassName: 'data-cell-wide',
                  className: 'nowrap p-4x5',
                  render: (t) => <AccountStateBadge status={t.status} />,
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
                          label: t.status === 'suspended' ? 'Activate' : 'Deactivate',
                          icon: <Power className="icon-md" />,
                          danger: t.status !== 'suspended',
                          onClick: () => dispatch(toggleTenantStatus(t.id)),
                        },
                      ]}
                    />
                  ),
                },
              ]}
              data={tenants}
              rowKey="id"
              headerRowClassName="text-small-semibold-body-2 askeva-table-head"
              className="text-body"
            />
          </div>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <Table
              columns={[
                {
                  key: 'business_owner',
                  label: <>Business &amp; Owner</>,
                  headerClassName: 'data-cell-wide',
                  className: 'p-4x5',
                  render: (req) => (
                    <><div className="text-semibold text-strong-2">{req.businessName}</div>
                    <div className="text-muted">{req.ownerName} ({req.ownerEmail})</div></>
                  ),
                },
                {
                  key: 'requested_integration',
                  label: 'Requested Integration',
                  headerClassName: 'data-cell-wide',
                  className: 'text-semibold p-4x5 text-primary-dark',
                  render: (req) => req.integrationName,
                },
                {
                  key: 'notes',
                  label: 'Notes',
                  headerClassName: 'data-cell-wide',
                  className: 'ellipsis text-secondary p-4x5 max-w-220px',
                  render: (req) => req.notes || '—',
                },
                {
                  key: 'requested_date',
                  label: 'Requested Date',
                  headerClassName: 'data-cell-wide',
                  className: 'text-muted nowrap p-4x5',
                  render: (req) => formatDate(req.createdAt),
                },
                {
                  key: 'status',
                  label: 'Status',
                  headerClassName: 'data-cell-wide',
                  className: 'nowrap p-4x5',
                  render: (req) => (
                    <Badge
                      tone={
                        req.status === 'approved'
                          ? 'emerald'
                          : req.status === 'rejected'
                          ? 'rose'
                          : 'amber'
                      }
                    >
                      {req.status}
                    </Badge>
                  ),
                },
                {
                  key: 'action',
                  label: 'Action',
                  headerClassName: 'text-right data-cell-wide',
                  className: 'text-right nowrap p-4x5',
                  render: (req) => req.status === 'pending' ? (
                      <div className="inline-row gap-1-5">
                        <Button
                          size="sm"
                          variant="primary"
                          leftIcon={<CheckCircle2 className="icon-sm" />}
                          onClick={() => dispatch(resolveIntegrationRequest(req.id, 'approved'))}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          leftIcon={<XCircle className="icon-sm" />}
                          onClick={() => dispatch(resolveIntegrationRequest(req.id, 'rejected'))}
                        >
                          Reject
                        </Button>
                      </div>
                    ) : (
                      <span className="text-faint">Processed</span>
                    ),
                },
              ]}
              data={integrationRequests}
              rowKey="id"
              emptyText="No integration add-on requests yet."
              headerRowClassName="text-small-semibold-body-2 askeva-table-head"
              className="text-small"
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
    </div>
  )
}
