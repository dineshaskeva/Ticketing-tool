import dayjs from 'dayjs'
import { COUNTRIES, INDIAN_STATES, SUBSCRIPTION_DURATIONS, TRIAL_DAYS } from '@/data/businessForm'

const toDay = (date) => (date ? dayjs(date).format('YYYY-MM-DD') : '')

/** The address fields as one line, for example "12 Main Road, Chennai, Tamil Nadu, India, 600040". */
export function joinAddress({ address, city, state, country, pincode }) {
  return [address.replace(/\s+/g, ' '), city, state, country, pincode]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')
}

/** The address fields of a business. Older businesses only have the one line, so it is split up. */
function getAddressFields(tenant) {
  if (tenant.country) {
    const { address = '', city = '', state = '', country, pincode = '' } = tenant
    return { address, city, state, country, pincode }
  }
  let text = (tenant.location || '').trim()
  const pincode = text.match(/[\s,]([1-9]\d{5})$/)?.[1] || ''
  if (pincode) text = text.slice(0, -pincode.length)

  const parts = text.split(',').map((part) => part.trim()).filter(Boolean)
  const country = COUNTRIES.includes(parts.at(-1)) ? parts.pop() : 'India'
  const state = INDIAN_STATES.includes(parts.at(-1)) ? parts.pop() : ''
  const city = parts.pop() || ''
  return { address: parts.join(', '), city, state, country, pincode }
}

/** End date of a plan: a fixed number of days for a trial, else `duration` months. */
export function getExpiryDate({ plan, duration, startDate }) {
  if (!startDate) return ''
  const start = dayjs(startDate)
  const end = plan === 'trial' ? start.add(TRIAL_DAYS, 'day') : start.add(Number(duration), 'month')
  return end.format('YYYY-MM-DD')
}

/** Is this business on a trial? Also true when it was suspended during the trial. */
const isOnTrial = (tenant) =>
  (tenant.status === 'suspended' ? tenant.statusBeforeSuspend : tenant.status) === 'trial'

/** Form values of a saved business. `plan` is 'trial' or a plan id. */
export function getBusinessForm(tenant, owner) {
  const isTrial = isOnTrial(tenant)
  const startDate = toDay(
    (isTrial ? tenant.trialStartedAt : tenant.subscriptionStartedAt) || tenant.joinedAt || tenant.createdAt
  )
  const expiryDate = toDay((isTrial && tenant.trialEndsAt) || tenant.renewalDate)
  const saved = tenant.durationMonths && String(tenant.durationMonths)
  const matching = SUBSCRIPTION_DURATIONS.find(
    ({ value }) => getExpiryDate({ duration: value, startDate }) === expiryDate
  )
  return {
    name: tenant.name,
    industry: tenant.industry || '',
    gstin: !tenant.gstin || tenant.gstin === 'PENDING' ? '' : tenant.gstin,
    businessEmail: tenant.contactEmail || tenant.ownerEmail || '',
    businessPhone: tenant.phone || '',
    website: tenant.website || '',
    ...getAddressFields(tenant),
    ownerName: tenant.ownerName || '',
    ownerEmail: tenant.ownerEmail || '',
    ownerPhone: owner?.phone || tenant.phone || '',
    password: '',
    confirmPassword: '',
    plan: isTrial ? 'trial' : tenant.planId,
    duration: saved || matching?.value || (tenant.billingCycle === 'Annual' ? '12' : '1'),
    startDate,
    expiryDate,
    status: tenant.status,
  }
}

/** Changes to save for an edited business. Plan dates are only included when they were edited. */
export function getBusinessPatch(form, initial, tenant) {
  const isTrial = form.plan === 'trial'
  const wasTrial = initial.plan === 'trial'
  const toIso = (day) => new Date(`${day}T00:00:00`).toISOString()

  const patch = {
    name: form.name.trim(),
    industry: form.industry,
    gstin: form.gstin || 'PENDING',
    contactPerson: form.ownerName.trim(),
    contactEmail: form.businessEmail.trim().toLowerCase(),
    phone: form.businessPhone.trim(),
    website: form.website.trim(),
    address: form.address.trim(),
    city: form.city.trim(),
    state: form.state.trim(),
    country: form.country,
    pincode: form.pincode.trim(),
    location: joinAddress(form),
    ownerName: form.ownerName.trim(),
    ownerEmail: form.ownerEmail.trim().toLowerCase(),
  }

  if (form.plan !== initial.plan) patch.planId = isTrial ? 'plan-growth' : form.plan
  if (tenant.status !== 'suspended') patch.status = form.status
  else if (isTrial !== wasTrial) patch.statusBeforeSuspend = isTrial ? 'trial' : 'active'

  if (!isTrial && (wasTrial || form.duration !== initial.duration)) {
    patch.durationMonths = Number(form.duration)
    patch.billingCycle = form.duration === '12' ? 'Annual' : 'Monthly'
  }
  if (isTrial !== wasTrial || form.startDate !== initial.startDate) {
    patch[isTrial ? 'trialStartedAt' : 'subscriptionStartedAt'] = toIso(form.startDate)
  }
  if (isTrial !== wasTrial || form.expiryDate !== initial.expiryDate) {
    patch.renewalDate = form.expiryDate
    if (isTrial) patch.trialEndsAt = toIso(form.expiryDate)
  }
  return patch
}
