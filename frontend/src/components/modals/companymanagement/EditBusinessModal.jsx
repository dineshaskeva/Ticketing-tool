import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Button, Form, FormSection, Input, Modal, Select } from '@/components/elements'
import { BusinessInfoFields, OwnerFields, PasswordInput } from '@/components/modals/companymanagement/BusinessFormFields'
import { SUBSCRIPTION_DURATIONS, SUBSCRIPTION_STATUSES, TRIAL_DAYS } from '@/data/businessForm'
import { selectBusinessOwner, updateTenant } from '@/redux/slices/platformSlice'
import { hashPassword } from '@/services/authService'
import { getBusinessForm, getBusinessPatch, getExpiryDate } from '@/utils/entities/businessUtils'

const FORM_ID = 'edit-business-form'
const CONFIRM_ID = 'edit-business-confirm-password'

/** Mounted only while the modal is open, so it always starts from the saved details. */
function EditBusinessForm({ tenant, onClose, onError }) {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const owner = useSelector((s) => selectBusinessOwner(s, tenant))

  const [initial] = useState(() => getBusinessForm(tenant, owner))
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})

  const change = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setErrors({})
    onError('')
  }
  // The end date follows the plan, duration and start date
  const changePeriod = (patch) => change({ ...patch, expiryDate: getExpiryDate({ ...form, ...patch }) })
  const bind = (field) => ({
    value: form[field],
    onChange: (e) => change({ [field]: e.target.value }),
  })

  const isTrial = form.plan === 'trial'
  const isSuspended = tenant.status === 'suspended'
  const planOptions = [
    { value: 'trial', label: `${TRIAL_DAYS} Days Free Trial` },
    ...plans
      .filter((p) => p.status !== 'inactive' || p.id === initial.plan)
      .map((p) => ({ value: p.id, label: p.name })),
  ]

  const handleSubmit = () => {
    if (form.password !== form.confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match.' })
      document.getElementById(CONFIRM_ID)?.focus()
      return
    }
    if (!form.startDate || !form.expiryDate || form.expiryDate <= form.startDate) {
      setErrors({ expiryDate: 'The expiry date must be after the start date.' })
      return
    }

    const res = dispatch(updateTenant(tenant.id, getBusinessPatch(form, initial, tenant), {
      name: form.ownerName.trim(),
      email: form.ownerEmail.trim().toLowerCase(),
      phone: form.ownerPhone.trim(),
      ...(form.password && { passwordHash: hashPassword(form.password) }),
    }))
    if (res.ok) onClose()
    else onError(res.error)
  }

  return (
    <Form id={FORM_ID} onSubmit={handleSubmit} className="stack-md">
      <BusinessInfoFields form={form} errors={errors} change={change} bind={bind} />

      <FormSection title="Business Owner Account">
        <OwnerFields bind={bind} />
        <PasswordInput
          label="New Password"
          placeholder="Min 6 characters"
          minLength={6}
          hint="Leave empty to keep the current password"
          {...bind('password')}
        />
        <PasswordInput
          id={CONFIRM_ID}
          label="Confirm New Password"
          placeholder="Re-enter new password"
          error={errors.confirmPassword}
          {...bind('confirmPassword')}
          required={Boolean(form.password)}
        />
      </FormSection>

      <FormSection title="Subscription Configuration">
        <Select
          label="Subscription Plan"
          options={planOptions}
          value={form.plan}
          onChange={(e) => {
            const plan = e.target.value
            const nextStatus = plan === 'trial' ? 'trial' : isTrial ? 'active' : form.status
            changePeriod({ plan, status: isSuspended ? form.status : nextStatus })
          }}
          required
        />
        <Select
          label="Subscription Duration"
          placeholder={`${TRIAL_DAYS} days`}
          options={SUBSCRIPTION_DURATIONS}
          value={isTrial ? '' : form.duration}
          onChange={(e) => changePeriod({ duration: e.target.value })}
          disabled={isTrial}
          required
        />
        <Input
          label="Subscription Start Date"
          type="date"
          value={form.startDate}
          onChange={(e) => changePeriod({ startDate: e.target.value })}
          required
        />
        <Input
          label="Subscription Expiry Date"
          type="date"
          hint="Set from the duration. Change it to extend or shorten."
          error={errors.expiryDate}
          {...bind('expiryDate')}
          required
        />
        <Select
          label="Subscription Status"
          // A trial plan is always Trial; paid plans are Active or Pending
          options={
            isSuspended
              ? [{ value: 'suspended', label: 'Suspended' }]
              : SUBSCRIPTION_STATUSES.map((s) => ({ ...s, disabled: (s.value === 'trial') !== isTrial }))
          }
          hint={isSuspended ? 'Reactivate the business to change this' : undefined}
          disabled={isSuspended}
          {...bind('status')}
          required
        />
      </FormSection>
    </Form>
  )
}

/** Edit every detail entered when the business was created. */
export function EditBusinessModal({ tenant, onClose }) {
  const [error, setError] = useState('')
  const close = () => {
    setError('')
    onClose()
  }

  return (
    <Modal
      open={Boolean(tenant)}
      onClose={close}
      title="Edit Business Details"
      description="Fields marked * are mandatory."
      size="2xl"
      footer={
        <>
          {error && (
            <div role="alert" className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel full-width">
              {error}
            </div>
          )}
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button type="submit" form={FORM_ID}>Save Changes</Button>
        </>
      }
    >
      {tenant && <EditBusinessForm key={tenant.id} tenant={tenant} onClose={close} onError={setError} />}
    </Modal>
  )
}
