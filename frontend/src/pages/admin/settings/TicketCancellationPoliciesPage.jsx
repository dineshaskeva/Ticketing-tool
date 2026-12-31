import { useState } from 'react'
import { Ban, RotateCcw, Save } from 'lucide-react'
import { Button, Checkbox, Toggle } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'

const STATUS_OPTIONS = [
  { key: 'new', label: 'New' },
  { key: 'assigned', label: 'To Do / Assigned' },
  { key: 'on_hold', label: 'On Hold / Waiting for Customer' },
]

export default function TicketCancellationPoliciesPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)

  const saved = getTicketSettings(companyId).ticketCancellationPolicies || {}
  const [form, setForm] = useState({
    allowCustomerCancellation: saved.allowCustomerCancellation !== false,
    allowedStatuses: Array.isArray(saved.allowedStatuses)
      ? saved.allowedStatuses.filter((s) => ['new', 'assigned', 'on_hold'].includes(s))
      : ['new', 'assigned', 'on_hold'],
    requireApproval: Boolean(saved.requireApproval),
    autoCancelWhenPermitted: saved.autoCancelWhenPermitted !== false,
    reasonMandatory: saved.reasonMandatory !== false,
    allowCustomerRemarks: saved.allowCustomerRemarks !== false,
    notifySupportOnRequest: saved.notifySupportOnRequest !== false,
  })

  const toggleStatus = (key) => {
    setForm((prev) => {
      const exists = prev.allowedStatuses.includes(key)
      return {
        ...prev,
        allowedStatuses: exists
          ? prev.allowedStatuses.filter((s) => s !== key)
          : [...prev.allowedStatuses, key],
      }
    })
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    updateTenantSettingsGroup(
      companyId || 'comp-nexora',
      'ticketCancellationPolicies',
      form,
      'Ticket Cancellation Policies saved'
    )
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'ticketCancellationPolicies', 'Cancellation policies reset')
    const fresh = getTicketSettings(companyId).ticketCancellationPolicies || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Ticket Cancellation Policies</span>
            </div>
            <h1 className="page-title">
              Ticket Cancellation Policies
            </h1>
            <p className="page-subtitle">
              Define when customers can cancel tickets, approval gates, and mandatory reason rules
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Policies
            </Button>
          </div>
        </div>
      )}

      {/* Cancellation Permissions */}
      <div className="card">
        <h2 className="card-title-row">
          <Ban className="icon-md-danger" /> Cancellation Permissions &amp; Requirements
        </h2>
        <div className="card-grid">
          {[
            { key: 'allowCustomerCancellation', label: 'Allow Customer Cancellation' },
            { key: 'requireApproval', label: 'Require Agent/Manager Approval' },
            { key: 'autoCancelWhenPermitted', label: 'Auto-Cancel When Permitted' },
            { key: 'reasonMandatory', label: 'Cancellation Reason Mandatory' },
            { key: 'allowCustomerRemarks', label: 'Allow Customer Remarks' },
            { key: 'notifySupportOnRequest', label: 'Notify Support on Request' },
          ].map((item) => (
            <div key={item.key} className="ticket-cancellation-policies-label-panel">
              <span className="text-small-semibold-body">{item.label}</span>
              <Toggle
                checked={Boolean(form[item.key])}
                onChange={(v) => setForm({ ...form, [item.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Status-based Rules */}
      <div className="card">
        <div>
          <h2 className="card-title">Allowed Ticket Statuses for Cancellation</h2>
          <p className="text-small-muted-spaced">
            {form.allowCustomerCancellation
              ? 'Locked while Allow Customer Cancellation is ON. Turn it OFF to edit allowed statuses.'
              : 'Select which ticket statuses customers are allowed to cancel.'}
          </p>
        </div>
        <div className="card-grid-tight">
          {STATUS_OPTIONS.map((st) => {
            const locked = Boolean(form.allowCustomerCancellation)
            return (
              <label
                key={st.key}
                className={`ticket-cancellation-policies-label-field-label ${
                  locked ? 'ticket-cancellation-policies-label-field-label-locked' : 'ticket-cancellation-policies-label-field-label-not-locked'
                }`}
              >
                <Checkbox
                  checked={form.allowedStatuses.includes(st.key)}
                  disabled={locked}
                  onChange={() => !locked && toggleStatus(st.key)}
                />
                <span className="text-small-semibold-title">{st.label}</span>
              </label>
            )
          })}
        </div>
      </div>
    </form>
  )
}
