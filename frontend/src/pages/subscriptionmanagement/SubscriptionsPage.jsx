import { useState } from 'react'
import { ArrowLeftRight, Ban, CheckCircle2, Clock, MoreVertical, Power, XCircle } from 'lucide-react'
import { Badge, Button, Dropdown, Modal } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import {
  assignTenantPlan,
  resolveIntegrationRequest,
  toggleTenantStatus,
} from '@/redux/slices/platformSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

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
          Super Admin <span className="text-pale dot-separator">/</span> Billing &amp; Subscriptions{' '}
          <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Subscriptions</span>
        </div>
        <h1 className="page-title">Subscriptions</h1>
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
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'text-body text-semibold clickable smooth tab-button',
              activeTab === tab.key
                ? 'tab-current'
                : 'text-muted hover-strong tab-idle-strong'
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
                  <th className="text-right data-cell-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divided-list text-body">
                {tenants.map((t) => {
                  const plan = plans.find((p) => p.id === t.planId)
                  return (
                    <tr key={t.id} className="hover-bg-surface-muted-70 smooth">
                      <td className="p-4x5">
                        <div className="text-semibold text-strong-2">{t.name}</div>
                        <div className="text-small text-muted mt-0-5">
                          {t.ownerName} · {t.ownerEmail}
                        </div>
                      </td>
                      <td className="p-4x5">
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
                      </td>
                      <td className="nowrap p-4x5">
                        <AccountStateBadge status={t.status} />
                      </td>
                      <td className="text-small nowrap text-secondary p-4x5">
                        {formatDate(t.renewalDate || t.trialEndsAt)}
                      </td>
                      <td className="text-right nowrap p-4x5">
                        <Dropdown
                          trigger={
                            <button
                              type="button"
                              className="p-1-5-rounded-2 text-muted clickable hover-bg-surface-subtle hover-strong"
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
                              onClick: () => dispatch(toggleTenantStatus(t.id)),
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
                  <th className="text-right data-cell-wide">Action</th>
                </tr>
              </thead>
              <tbody className="divided-list text-small">
                {integrationRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center-muted pt-10-pb-10">
                      No integration add-on requests yet.
                    </td>
                  </tr>
                ) : (
                  integrationRequests.map((req) => (
                    <tr key={req.id} className="hover-bg-surface-muted-70 smooth">
                      <td className="p-4x5">
                        <div className="text-semibold text-strong-2">{req.businessName}</div>
                        <div className="text-muted">{req.ownerName} ({req.ownerEmail})</div>
                      </td>
                      <td className="text-semibold p-4x5 text-primary-dark">
                        {req.integrationName}
                      </td>
                      <td className="ellipsis text-secondary p-4x5 max-w-220px">
                        {req.notes || '—'}
                      </td>
                      <td className="text-muted nowrap p-4x5">
                        {formatDate(req.createdAt)}
                      </td>
                      <td className="nowrap p-4x5">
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
                      <td className="text-right nowrap p-4x5">
                        {req.status === 'pending' ? (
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
          <div className="row justify-end wrap-gap-2 full-width">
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
            <div className="text-small text-semibold text-body-2">Billing Cycle</div>
            <div className="row gap-5 wrap">
              {[
                { value: 'Monthly', label: 'Monthly' },
                { value: 'Annual', label: 'Annual (2 months free)' },
              ].map((opt) => (
                <label key={opt.value} className="inline-row text-small medium clickable gap-2 subscriptions-label-field-label">
                  <input
                    type="radio"
                    name="billingCycle"
                    checked={billingCycle === opt.value}
                    onChange={() => setBillingCycle(opt.value)}
                    className="accent-color-var-primary"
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
                    'row smooth-all-p-3-5-outlined-rounded-3 between gap-3 full-width subscriptions-next-plan-id-button',
                    isSelected
                      ? 'subscriptions-next-plan-id-button-selected'
                      : 'choice-idle'
                  )}
                >
                  <div className="stack-tight">
                    <div className="row gap-2">
                      <span className="text-body bold text-strong-2">{p.name}</span>
                      <span
                        className={cn(
                          'text-10px text-semibold p-0-5x2 rounded-1-5',
                          isCurrent
                            ? 'text-success-700 bg-success-50'
                            : relation === 'Upgrade'
                            ? 'bg-sky-50-sky-700'
                            : 'text-warning-700 bg-warning-50'
                        )}
                      >
                        {relation}
                      </span>
                    </div>
                    <div className="text-11px text-muted">
                      Depts: <strong>{p.maxDepartments}</strong> · Agents: <strong>{p.maxAgents}</strong> · Queues:{' '}
                      <strong>{p.maxQueues}</strong> · Tickets/mo: <strong>{p.maxTicketsPerMonth?.toLocaleString()}</strong>
                    </div>
                  </div>
                  <div className="text-right keep-size">
                    <span className="text-body bold text-strong-2">{formatINR(price)}</span>
                    <span className="text-small text-muted">/{billingCycle === 'Annual' ? 'yr' : 'mo'}</span>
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
