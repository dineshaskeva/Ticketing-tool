import { useState } from 'react'
import dayjs from 'dayjs'
import { Eye, EyeOff } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { Button, CreatableSelect, Form, FormSection, Input, Modal, Select, Textarea } from '@/components/elements'
import {
  COUNTRIES,
  INDIAN_STATES,
  INITIAL_PLANS,
  SUBSCRIPTION_DURATIONS,
  SUBSCRIPTION_STATUSES,
  TRIAL_DAYS,
} from '@/data/businessForm'
import { addIndustry, addTenant } from '@/redux/slices/platformSlice'
import { completeUrl, formatDate, formatINR } from '@/utils/helpers/formatters'

const FORM_ID = 'create-business-form'
const CONFIRM_ID = 'create-business-confirm-password'

const PHONE_RULES = {
  type: 'tel',
  placeholder: '+91 98765 43210',
  pattern: '[0-9+\\(\\)\\-\\s]{7,20}',
  title: 'Enter a valid phone number, for example +91 98765 43210',
}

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

function getExpiryDate({ plan, duration, startDate }) {
  if (!startDate) return ''
  const start = dayjs(startDate)
  const end = plan === 'trial' ? start.add(TRIAL_DAYS, 'day') : start.add(Number(duration), 'month')
  return end.format('YYYY-MM-DD')
}

function getPlanNote({ plan, status, startDate }, label) {
  const name = plan === 'trial' ? label : `${label} plan`
  if (status === 'pending') return `${name} is pending until payment is confirmed.`
  const today = dayjs().format('YYYY-MM-DD')
  if (startDate === today) return `${name} starts today.`
  return `${name} ${startDate > today ? 'starts' : 'started'} on ${formatDate(startDate)}.`
}

function PasswordInput(props) {
  const [shown, setShown] = useState(false)
  return (
    <Input
      {...props}
      type={shown ? 'text' : 'password'}
      autoComplete="new-password"
      rightSlot={
        <Button
          variant="plain"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? `Hide ${props.label}` : `Show ${props.label}`}
          className="text-faint clickable hover-body"
        >
          {shown ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
        </Button>
      }
    />
  )
}

/** `onCreated` gets the new business, for the welcome message. */
export function CreateBusinessModal({ open, onClose, onCreated }) {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const industries = useSelector((s) => s.platform.industries)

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
  const isIndia = form.country === 'India'
  const expiryDate = getExpiryDate(form)
  const planChoice = INITIAL_PLANS.find((p) => p.value === form.plan)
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
      location: [form.address.replace(/\s+/g, ' '), form.city, form.state, form.country, form.pincode]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(', '),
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
        <FormSection title="Business Information">
          <Input label="Business / Company Name" placeholder="e.g. Acme Tech Pvt Ltd" {...bind('name')} required />
          <CreatableSelect
            label="Industry"
            placeholder="Select industry"
            addPlaceholder="Add new industry"
            options={industries}
            value={form.industry}
            onChange={(industry) => change({ industry })}
            onAddOption={(name) => dispatch(addIndustry(name))}
            error={errors.industry}
            required
          />
          <Input
            label="GSTIN"
            placeholder="27AAACR5055K1Z7"
            maxLength={15}
            pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]"
            title="Enter a valid 15-character GSTIN, for example 27AAACR5055K1Z7"
            value={form.gstin}
            onChange={(e) => change({ gstin: e.target.value.trim().toUpperCase() })}
          />
          <Input label="Business Email" type="email" placeholder="contact@company.com" {...bind('businessEmail')} required />
          <Input label="Business Phone Number" {...PHONE_RULES} {...bind('businessPhone')} required />
          <Input
            label="Business Website"
            type="url"
            placeholder="https://example.com"
            {...bind('website')}
            onBlur={() => change({ website: completeUrl(form.website) })}
          />
          <div className="form-wide">
            <Textarea label="Business Address" placeholder="Building, street and area" rows={2} {...bind('address')} />
          </div>
          <Input label="City" placeholder="e.g. Chennai" {...bind('city')} />
          {isIndia ? (
            <Select
              label="State"
              placeholder="Select state"
              options={INDIAN_STATES}
              showSearch
              optionFilterProp="label"
              {...bind('state')}
            />
          ) : (
            <Input label="State" placeholder="State or province" {...bind('state')} />
          )}
          <Select
            label="Country"
            options={COUNTRIES}
            showSearch
            optionFilterProp="label"
            value={form.country}
            onChange={(e) => change({ country: e.target.value, state: '', pincode: '' })}
            required
          />
          <Input
            label="Pincode"
            placeholder={isIndia ? '600040' : 'Postal code'}
            {...(isIndia && {
              inputMode: 'numeric',
              maxLength: 6,
              pattern: '[1-9][0-9]{5}',
              title: 'Enter a 6-digit pincode',
            })}
            {...bind('pincode')}
          />
        </FormSection>

        <FormSection title="Business Owner Account">
          <div className="form-wide">
            <Input label="Owner Full Name" placeholder="e.g. Priya Sharma" {...bind('ownerName')} required />
          </div>
          <Input
            label="Owner Email / Login Email"
            type="email"
            placeholder="owner@company.com"
            autoComplete="off"
            {...bind('ownerEmail')}
            required
          />
          <Input label="Owner Mobile Number" {...PHONE_RULES} {...bind('ownerPhone')} required />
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
            options={INITIAL_PLANS.map(({ value, label }) => ({ value, label }))}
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
