import { useState } from 'react'
import dayjs from 'dayjs'
import { useDispatch, useSelector } from 'react-redux'
import { Button, Form, FormSection, Input, Modal, Select } from '@/components/elements'
import { BusinessInfoFields, OwnerFields, PasswordInput } from '@/components/modals/companymanagement/BusinessFormFields'
import {
  INITIAL_PLANS,
  SUBSCRIPTION_DURATIONS,
  SUBSCRIPTION_STATUSES,
  TRIAL_DAYS,
} from '@/data/businessForm'
import { addTenant } from '@/redux/slices/platformSlice'
import { getExpiryDate, joinAddress } from '@/utils/entities/businessUtils'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

const FORM_ID = 'create-business-form'
const CONFIRM_ID = 'create-business-confirm-password'

const getEmptyForm = () => ({
  name: '',
  industry: '',
  gstin: '',
  businessEmail: '',
  businessPhone: '',
  website: '',
  address: '',
  city: '',
  state: '',
  country: 'India',
  pincode: '',
  ownerName: '',
  ownerEmail: '',
  ownerPhone: '',
  password: '',
  confirmPassword: '',
  plan: 'trial',
  duration: '1',
  startDate: dayjs().format('YYYY-MM-DD'),
  status: 'trial',
})

function getPlanNote({ plan, status, startDate }, label) {
  const name = plan === 'trial' ? label : `${label} plan`
  if (status === 'pending') return `${name} is pending until payment is confirmed.`
  const today = dayjs().format('YYYY-MM-DD')
  if (startDate === today) return `${name} starts today.`
  return `${name} ${startDate > today ? 'starts' : 'started'} on ${formatDate(startDate)}.`
}

/** `onCreated` gets the new business, for the welcome message. */
export function CreateBusinessModal({ open, onClose, onCreated }) {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)

  const [form, setForm] = useState(getEmptyForm)
  const [errors, setErrors] = useState({})

  const change = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setErrors({})
  }
  const bind = (field) => ({
    value: form[field],
    onChange: (e) => change({ [field]: e.target.value }),
  })

  const isTrial = form.plan === 'trial'
  const expiryDate = getExpiryDate(form)
  const planChoice = INITIAL_PLANS.find((p) => p.value === form.plan)
  // Deactivated plans cannot be chosen
  const planOptions = INITIAL_PLANS.filter(
    (o) => o.value === 'trial' || plans.find((p) => p.id === o.planId)?.status !== 'inactive'
  ).map(({ value, label }) => ({ value, label }))
  const platformPlan = plans.find((p) => p.id === planChoice.planId) || plans[0]

  const handleSubmit = () => {
    if (!form.industry) {
      setErrors({ industry: 'Select an industry.' })
      document.getElementById(FORM_ID)?.scrollIntoView({ block: 'start' })
      return
    }
    if (form.password !== form.confirmPassword) {
      setErrors({ confirmPassword: 'Passwords do not match.' })
      document.getElementById(CONFIRM_ID)?.focus()
      return
    }

    const res = dispatch(addTenant({
      name: form.name,
      industry: form.industry,
      gstin: form.gstin,
      contactPerson: form.ownerName,
      contactEmail: form.businessEmail,
      phone: form.businessPhone,
      website: form.website,
      location: joinAddress(form),
      address: form.address,
      city: form.city,
      state: form.state,
      country: form.country,
      pincode: form.pincode,
      ownerName: form.ownerName,
      ownerEmail: form.ownerEmail,
      ownerPhone: form.ownerPhone,
      password: form.password,
      planId: platformPlan?.id,
      status: form.status,
      startDate: form.startDate,
      expiryDate,
      durationMonths: Number(form.duration),
      silent: true, // the welcome message replaces the notifications
      cycle: SUBSCRIPTION_DURATIONS.find((d) => d.value === form.duration).label,
    }))
    if (!res.ok) {
      setErrors({ form: res.error })
      return
    }
    onCreated({
      businessName: res.tenant.name,
      tenantId: res.tenant.id,
      ownerName: res.owner.name,
      planNote: getPlanNote(form, planChoice.label),
    })
    setForm(getEmptyForm())
    setErrors({})
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Business / Tenant"
      description="Fields marked * are mandatory."
      size="2xl"
      footer={
        <>
          {errors.form && (
            <div role="alert" className="text-small medium bg-danger-50 text-danger-700 rounded-3 companies-onboard-error-panel full-width">
              {errors.form}
            </div>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID}>
            Create Business &amp; Owner Account
          </Button>
        </>
      }
    >
      <Form id={FORM_ID} onSubmit={handleSubmit} className="stack-md">
        <BusinessInfoFields form={form} errors={errors} change={change} bind={bind} />

        <FormSection title="Business Owner Account">
          <OwnerFields bind={bind} />
          <PasswordInput
            label="Create Password"
            placeholder="Min 6 characters"
            minLength={6}
            {...bind('password')}
            required
          />
          <PasswordInput
            id={CONFIRM_ID}
            label="Confirm Password"
            placeholder="Re-enter password"
            error={errors.confirmPassword}
            {...bind('confirmPassword')}
            required
          />
        </FormSection>

        <FormSection title="Subscription Configuration">
          <Select
            label="Initial Subscription Plan"
            options={planOptions}
            value={form.plan}
            onChange={(e) => {
              const plan = e.target.value
              const nextStatus = plan === 'trial' ? 'trial' : isTrial ? 'active' : form.status
              change({ plan, status: nextStatus })
            }}
            hint={
              platformPlan &&
              `${isTrial ? 'Free, with' : 'Uses'} ${platformPlan.name} plan limits: ${platformPlan.maxAgents} agents${
                isTrial ? '' : `, ${formatINR(platformPlan.monthlyPrice)}/mo`
              }`
            }
            required
          />
          <Select
            label="Subscription Duration"
            placeholder={`${TRIAL_DAYS} days`}
            options={SUBSCRIPTION_DURATIONS}
            value={isTrial ? '' : form.duration}
            onChange={(e) => change({ duration: e.target.value })}
            disabled={isTrial}
            hint={isTrial ? 'Fixed for the free trial' : undefined}
            required
          />
          <Input label="Subscription Start Date" type="date" {...bind('startDate')} required />
          <Input
            label="Subscription Expiry Date"
            value={expiryDate ? formatDate(expiryDate) : ''}
            variant="filled"
            hint="Calculated automatically"
            readOnly
          />
          <Select
            label="Subscription Status"
            // A trial plan is always Trial; paid plans are Active or Pending
            options={SUBSCRIPTION_STATUSES.map((s) => ({ ...s, disabled: (s.value === 'trial') !== isTrial }))}
            {...bind('status')}
            required
          />
        </FormSection>
      </Form>
    </Modal>
  )
}
