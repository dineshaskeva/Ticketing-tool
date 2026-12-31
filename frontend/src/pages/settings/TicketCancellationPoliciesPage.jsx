import { useState } from 'react'
import { Ban, RotateCcw, Save } from 'lucide-react'
import { Button, Checkbox, Form, Toggle } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  resetTenantSettingsGroup,
  selectTicketSettings,
  updateTenantSettingsGroup,
} from '@/redux/slices/financeSlice'
import { getCancellationStatusOptions } from '@/utils/entities/settingsUtils'

const STATUS_OPTIONS = getCancellationStatusOptions()

export default function TicketCancellationPoliciesPage({ embedded = false }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const saved = selectTicketSettings(store.getState(), companyId).ticketCancellationPolicies || {}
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
    dispatch(updateTenantSettingsGroup(
      companyId || 'comp-nexora',
      'ticketCancellationPolicies',
      form,
      'Ticket Cancellation Policies saved'
    ))
  }

  const handleReset = () => {
    dispatch(resetTenantSettingsGroup(companyId, 'ticketCancellationPolicies', 'Cancellation policies reset'))
    const fresh = selectTicketSettings(store.getState(), companyId).ticketCancellationPolicies || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <Form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="stack-column-gap-4 between page-header">
          <div>
            <div className="text-small text-muted mb-1">
              Company Settings <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">Ticket Cancellation Policies</span>
            </div>
            <h1 className="page-title">
              Ticket Cancellation Policies
            </h1>
            <p className="text-body text-muted mt-0-5">
              Define when customers can cancel tickets, approval gates, and mandatory reason rules
            </p>
          </div>

          <div className="row gap-2-5">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<RotateCcw className="icon-md" />}
              onClick={handleReset}
            >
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
        <h2 className="row text-body gap-2-bold-strong">
          <Ban className="icon-md text-danger-600" /> Cancellation Permissions &amp; Requirements
        </h2>
        <div className="grid-1 gap-4 card-grid">
          {[
            { key: 'allowCustomerCancellation', label: 'Allow Customer Cancellation' },
            { key: 'requireApproval', label: 'Require Agent/Manager Approval' },
            { key: 'autoCancelWhenPermitted', label: 'Auto-Cancel When Permitted' },
            { key: 'reasonMandatory', label: 'Cancellation Reason Mandatory' },
            { key: 'allowCustomerRemarks', label: 'Allow Customer Remarks' },
            { key: 'notifySupportOnRequest', label: 'Notify Support on Request' },
          ].map((item) => (
            <div key={item.key} className="row rounded-3-border between p-3-5">
              <span className="text-small text-semibold text-body-2">{item.label}</span>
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
          <h2 className="text-body bold text-strong-2">Allowed Ticket Statuses for Cancellation</h2>
          <p className="text-small text-muted mt-0-5">
            {form.allowCustomerCancellation
              ? 'Locked while Allow Customer Cancellation is ON. Turn it OFF to edit allowed statuses.'
              : 'Select which ticket statuses customers are allowed to cancel.'}
          </p>
        </div>
        <div className="grid-1 gap-3 card-grid-tight">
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
                <span className="text-small text-semibold-title">{st.label}</span>
              </label>
            )
          })}
        </div>
      </div>
    </Form>
  )
}
