import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock, MoreVertical, Power, XCircle } from 'lucide-react'
import { Badge, Button, Dropdown, Modal } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

function AccountStateBadge({ status }) {
  if (status === 'trial') {
    return (
      <span className="subscriptions-trial-label">
        <Clock className="icon-xs" /> Trial
      </span>
    )
  }
  if (status === 'suspended') {
    return (
      <span className="subscriptions-suspended-label">
        <Ban className="icon-xs" /> Suspended
      </span>
    )
  }
  return (
    <span className="subscriptions-active-label">
      <CheckCircle2 className="icon-xs" /> Active
    </span>
  )
}

export default function SubscriptionsPage() {
  const tenants = usePlatformStore((s) => s.tenants)
  const plans = usePlatformStore((s) => s.plans)
  const integrationRequests = usePlatformStore((s) => s.integrationRequests) || []
  const assignTenantPlan = usePlatformStore((s) => s.assignTenantPlan)
  const toggleTenantStatus = usePlatformStore((s) => s.toggleTenantStatus)
  const resolveIntegrationRequest = usePlatformStore((s) => s.resolveIntegrationRequest)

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
    assignTenantPlan(editingTenant.id, nextPlanId, { billingCycle, scheduleAtRenewal })
    setEditingTenant(null)
  }

  return (
    <div className="stack-lg">
      <div>
        <div className="stat-label">
          Super Admin <span className="dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">Subscriptions</span>
        </div>
        <h1 className="page-title">Subscriptions</h1>
        <p className="page-subtitle">
          Manage Owner subscriptions, plan renewals, and integration add-on requests
        </p>
      </div>

      {/* Tabs (Owner Subscriptions & Integration Add-on Requests) */}
      <div className="tab-bar">
        {[
          { key: 'subscriptions', label: `Owner Subscriptions (${tenants.length})` },
          { key: 'integrations', label: `Integration Add-on Requests (${integrationRequests.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'tab-button',
              activeTab === tab.key
                ? 'tab-current'
                : 'tab-idle-strong'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'subscriptions' ? (
        <div className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr className="text-small-semibold-body-2 askeva-table-head">
                  <th className="data-cell-wide">Owner / Business</th>
                  <th className="data-cell-wide">Current Plan</th>
                  <th className="data-cell-wide">Subscription State</th>
                  <th className="data-cell-wide">Renewal</th>
                  <th className="data-cell-wide-right">Action</th>
                </tr>
              </thead>
              <tbody className="table-body-large">
                {tenants.map((t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  return (
                    <tr key={t.id} className="data-row">
                      <td className="subscriptions-name-table-cell">
                        <div className="text-semibold-strong">{t.name}</div>
                        <div className="text-small-muted-spaced">
                          {t.ownerName} · {t.ownerEmail}
                        </div>
                      </td>
                      <td className="subscriptions-name-table-cell">
                        <div className="subscriptions-scheduled-plan-name-column">
                          <span className="subscriptions-mo-label">
                            {plan?.name || t.plan || 'Growth'} ({formatINR(plan?.monthlyPrice || 3999)}/mo · {t.billingCycle || 'Monthly'})
                          </span>
                          {t.scheduledPlanName && (
                            <span className="subscriptions-scheduled-label">
                              Scheduled &rarr; {t.scheduledPlanName} on {t.scheduledDate || formatDate(t.renewalDate)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="subscriptions-table-cell">
                        <AccountStateBadge status={t.status} />
                      </td>
                      <td className="subscriptions-table-cell-2">
                        {formatDate(t.renewalDate || t.trialEndsAt)}
                      </td>
                      <td className="subscriptions-table-cell-3">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              className="icon-button"
                            >
                              <MoreVertical className="icon-md" />
                            </button>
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
                              onClick: () => toggleTenantStatus(t.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="table-card">
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr className="text-small-semibold-body-2 askeva-table-head">
                  <th className="data-cell-wide">Business &amp; Owner</th>
                  <th className="data-cell-wide">Requested Integration</th>
                  <th className="data-cell-wide">Notes</th>
                  <th className="data-cell-wide">Requested Date</th>
                  <th className="data-cell-wide">Status</th>
                  <th className="data-cell-wide-right">Action</th>
                </tr>
              </thead>
              <tbody className="table-body">
                {integrationRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="table-empty">
                      No integration add-on requests yet.
                    </td>
                  </tr>
                ) : (
                  integrationRequests.map((req) => (
                    <tr key={req.id} className="data-row">
                      <td className="subscriptions-name-table-cell">
                        <div className="text-semibold-strong">{req.businessName}</div>
                        <div className="text-muted">{req.ownerName} ({req.ownerEmail})</div>
                      </td>
                      <td className="subscriptions-integration-name-table-cell">
                        {req.integrationName}
                      </td>
                      <td className="subscriptions-notes-table-cell">
                        {req.notes || '—'}
                      </td>
                      <td className="subscriptions-table-cell-4">
                        {formatDate(req.createdAt)}
                      </td>
                      <td className="subscriptions-table-cell">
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
                      </td>
                      <td className="subscriptions-table-cell-3">
                        {req.status === 'pending' ? (
                          <div className="inline-row">
                            <Button
                              size="sm"
                              variant="primary"
                              leftIcon={<CheckCircle2 className="icon-sm" />}
                              onClick={() => resolveIntegrationRequest(req.id, 'approved')}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XCircle className="icon-sm" />}
                              onClick={() => resolveIntegrationRequest(req.id, 'rejected')}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-faint">Processed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(editingTenant)}
        onClose={() => setEditingTenant(null)}
        title={editingTenant ? `Change Subscription — ${editingTenant.name}` : 'Change Subscription'}
        size="lg"
        footer={
          <div className="subscriptions-cancel-actions">
            <Button variant="secondary" onClick={() => setEditingTenant(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={() => handleSave(null, true)}
            >
              Schedule at Renewal
            </Button>
            <Button type="submit" form="change-plan-form">
              Apply Plan Change
            </Button>
          </div>
        }
      >
        <form id="change-plan-form" onSubmit={(e) => handleSave(e, false)} className="stack-md">
          <div className="stack-xs">
            <div className="text-small-semibold-body">Billing Cycle</div>
            <div className="subscriptions-row">
              {[
                { value: 'Monthly', label: 'Monthly' },
                { value: 'Annual', label: 'Annual (2 months free)' },
              ].map((opt) => (
                <label key={opt.value} className="subscriptions-label-field-label">
                  <input
                    type="radio"
                    name="billingCycle"
                    checked={billingCycle === opt.value}
                    onChange={() => setBillingCycle(opt.value)}
                    className="subscriptions-billing-cycle-input"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="stack-sm-tight">
            {plans.filter((p) => p.status !== 'inactive').map((p, idx) => {
              const currentIdx = plans.findIndex((cp) => cp.id === editingTenant?.planId)
              const isCurrent = p.id === editingTenant?.planId
              const isSelected = p.id === nextPlanId
              const relation = isCurrent ? 'Current' : idx > currentIdx ? 'Upgrade' : 'Downgrade'
              const price = billingCycle === 'Annual' ? p.annualPrice : p.monthlyPrice
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setNextPlanId(p.id)}
                  className={cn(
                    'subscriptions-next-plan-id-button',
                    isSelected
                      ? 'subscriptions-next-plan-id-button-selected'
                      : 'choice-idle'
                  )}
                >
                  <div className="stack-tight">
                    <div className="row">
                      <span className="card-title">{p.name}</span>
                      <span
                        className={cn(
                          'subscriptions-relation-label',
                          isCurrent
                            ? 'subscriptions-relation-label-current'
                            : relation === 'Upgrade'
                            ? 'subscriptions-relation-label-upgrade'
                            : 'subscriptions-relation-label-not-upgrade'
                        )}
                      >
                        {relation}
                      </span>
                    </div>
                    <div className="text-tiny-muted">
                      Depts: <strong>{p.maxDepartments}</strong> · Agents: <strong>{p.maxAgents}</strong> · Queues:{' '}
                      <strong>{p.maxQueues}</strong> · Tickets/mo: <strong>{p.maxTicketsPerMonth?.toLocaleString()}</strong>
                    </div>
                  </div>
                  <div className="subscriptions-yr-text">
                    <span className="card-title">{formatINR(price)}</span>
                    <span className="text-small-muted">/{billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
                  </div>
                </button>
              )
            })}
          </div>
        </form>
      </Modal>
    </div>
  )
}
