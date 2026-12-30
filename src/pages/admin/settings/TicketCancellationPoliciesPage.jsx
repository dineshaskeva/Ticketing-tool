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
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Ticket Cancellation Policies</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Ticket Cancellation Policies
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Define when customers can cancel tickets, approval gates, and mandatory reason rules
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave}>
              Save Policies
            </Button>
          </div>
        </div>
      )}

      {/* Cancellation Permissions */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Ban className="w-4 h-4 text-rose-600" /> Cancellation Permissions &amp; Requirements
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'allowCustomerCancellation', label: 'Allow Customer Cancellation' },
            { key: 'requireApproval', label: 'Require Agent/Manager Approval' },
            { key: 'autoCancelWhenPermitted', label: 'Auto-Cancel When Permitted' },
            { key: 'reasonMandatory', label: 'Cancellation Reason Mandatory' },
            { key: 'allowCustomerRemarks', label: 'Allow Customer Remarks' },
            { key: 'notifySupportOnRequest', label: 'Notify Support on Request' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-700">{item.label}</span>
              <Toggle
                checked={Boolean(form[item.key])}
                onChange={(v) => setForm({ ...form, [item.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Status-based Rules */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Allowed Ticket Statuses for Cancellation</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {form.allowCustomerCancellation
              ? 'Locked while Allow Customer Cancellation is ON. Turn it OFF to edit allowed statuses.'
              : 'Select which ticket statuses customers are allowed to cancel.'}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {STATUS_OPTIONS.map((st) => {
            const locked = Boolean(form.allowCustomerCancellation)
            return (
              <label
                key={st.key}
                className={`flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 ${
                  locked ? 'bg-slate-50 opacity-65 cursor-not-allowed' : 'hover:bg-slate-50 cursor-pointer'
                }`}
              >
                <Checkbox
                  checked={form.allowedStatuses.includes(st.key)}
                  disabled={locked}
                  onChange={() => !locked && toggleStatus(st.key)}
                />
                <span className="text-xs font-semibold text-slate-800">{st.label}</span>
              </label>
            )
          })}
        </div>
      </div>
    </form>
  )
}
