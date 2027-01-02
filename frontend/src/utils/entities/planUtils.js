import { getDefaultIntegrations, getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { getCoreModules } from '@/utils/entities/subscriptionUtils'

const ALL_MODULES = getDefaultTicketingModules()
const ALL_INTEGRATIONS = getDefaultIntegrations()

/** Integrations a plan can include. Plans store their ids. */
const PLAN_INTEGRATIONS = ALL_INTEGRATIONS.filter((i) => i.category === 'communication')
const PLAN_INTEGRATION_IDS = PLAN_INTEGRATIONS.map((i) => i.id)

const isBlank = (value) => value === null || value === undefined || value === ''

export const PLAN_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export const PLAN_PRICE_FIELDS = [
  { key: 'monthlyPrice', label: 'Monthly Price (INR)' },
  { key: 'annualPrice', label: 'Annual Price (INR)' },
]

/** How the annual price is worked out from the monthly price. */
export const ANNUAL_RULE_OPTIONS = [
  { value: 'freeMonths', label: 'Free Months (e.g. 2 or 3 months free)' },
  { value: 'discount', label: 'Discount Percentage (% off)' },
  { value: 'custom', label: 'Custom Annual Price' },
]

/** The one field each annual billing rule asks for. */
export const ANNUAL_RULE_FIELDS = {
  freeMonths: { key: 'annualFreeMonths', label: 'Free Months', min: 1, max: 11 },
  discount: { key: 'annualDiscountPercent', label: 'Discount (%)', min: 1, max: 99 },
  custom: { key: 'annualPrice', label: 'Annual Price (INR)' },
}

export const PLAN_LIMIT_FIELDS = [
  { key: 'maxAgents', label: 'Max Agents' },
  { key: 'maxDepartments', label: 'Max Departments' },
  { key: 'maxQueues', label: 'Max Queues' },
  { key: 'maxTicketsPerMonth', label: 'Tickets / Month' },
  { key: 'maxMessagesPerMonth', label: 'Messages / Month' },
]

const NEW_PLAN_FORM = {
  name: '',
  tagline: '',
  monthlyPrice: null,
  annualPrice: null,
  annualBillingRule: 'custom',
  annualFreeMonths: 2,
  annualDiscountPercent: 10,
  status: 'active',
  maxAgents: 10,
  maxDepartments: 3,
  maxQueues: 3,
  maxTicketsPerMonth: 500,
  maxMessagesPerMonth: 2000,
  enabledModules: getCoreModules(),
  enabledIntegrations: ['int-biz-razorpay'],
}

/** Annual price under the plan's billing rule, or null while a needed value is missing. */
export function getAnnualPrice(plan) {
  const rule = ANNUAL_RULE_FIELDS[plan.annualBillingRule] ? plan.annualBillingRule : 'custom'
  const ruleValue = plan[ANNUAL_RULE_FIELDS[rule].key]
  if (rule === 'custom') return ruleValue ?? null
  if (isBlank(plan.monthlyPrice) || isBlank(ruleValue)) return null
  if (rule === 'freeMonths') return Math.round(plan.monthlyPrice * (12 - ruleValue))
  return Math.round(plan.monthlyPrice * 12 * (1 - ruleValue / 100))
}

/** The billing rule in words, such as "2 months free". */
export function describeAnnualRule(plan) {
  if (plan.annualBillingRule === 'freeMonths') {
    return `${plan.annualFreeMonths} ${plan.annualFreeMonths === 1 ? 'month' : 'months'} free`
  }
  if (plan.annualBillingRule === 'discount') return `${plan.annualDiscountPercent}% off`
  return 'Custom Annual Price'
}

/** Rupees saved by paying for a year instead of 12 single months. */
export function getAnnualSaving(monthlyPrice, annualPrice) {
  const monthly = Number(monthlyPrice) || 0
  const annual = Number(annualPrice) || 0
  return annual > 0 ? Math.max(0, monthly * 12 - annual) : 0
}

export function getPlanSavePercent(plan) {
  const saving = getAnnualSaving(plan?.monthlyPrice, plan?.annualPrice)
  return saving > 0 ? Math.round((saving / (plan.monthlyPrice * 12)) * 100) : 0
}

export function getPlanIntegrations() {
  return PLAN_INTEGRATIONS
}

/** Form values for a saved plan, or the starting values when there is no plan. */
export function createPlanForm(plan) {
  if (!plan) return { ...NEW_PLAN_FORM }
  const saved = Object.fromEntries(
    Object.keys(NEW_PLAN_FORM).map((key) => [key, plan[key] ?? null])
  )
  return {
    ...saved,
    name: plan.name || '',
    tagline: plan.tagline || '',
    status: plan.status === 'inactive' ? 'inactive' : 'active',
    annualBillingRule: plan.annualBillingRule || NEW_PLAN_FORM.annualBillingRule,
    annualFreeMonths: plan.annualFreeMonths ?? NEW_PLAN_FORM.annualFreeMonths,
    annualDiscountPercent: plan.annualDiscountPercent ?? NEW_PLAN_FORM.annualDiscountPercent,
    enabledModules: ALL_MODULES.filter((m) => plan.enabledModules?.includes(m)),
    enabledIntegrations: PLAN_INTEGRATION_IDS.filter((id) => plan.enabledIntegrations?.includes(id)),
  }
}

/** The values to save. Integrations the form does not show are kept as they were. */
export function planFormToPayload(form, plan) {
  const hidden = (plan?.enabledIntegrations || []).filter((id) => !PLAN_INTEGRATION_IDS.includes(id))
  return {
    ...form,
    name: form.name.trim(),
    tagline: form.tagline.trim(),
    annualPrice: getAnnualPrice(form),
    enabledIntegrations: [...form.enabledIntegrations, ...hidden],
  }
}

/** Error messages by step, then by field. A step without errors is an empty object. */
export function validatePlanForm(form, otherPlans = []) {
  const basics = {}
  const limits = {}
  const name = form.name.trim().toLowerCase()

  if (!name) basics.name = 'Plan name is required.'
  else if (otherPlans.some((p) => p.name.trim().toLowerCase() === name)) {
    basics.name = 'Another plan already uses this name.'
  }
  const ruleField = ANNUAL_RULE_FIELDS[form.annualBillingRule]
  const priceFields = [PLAN_PRICE_FIELDS[0], ruleField]
  priceFields.forEach(({ key, label, min = 0, max = Infinity }) => {
    if (isBlank(form[key])) basics[key] = `${label} is required.`
    else if (form[key] < min || form[key] > max) basics[key] = `Enter a number from ${min} to ${max}.`
  })
  if (!form.status) basics.status = 'Plan status is required.'

  PLAN_LIMIT_FIELDS.forEach(({ key, label }) => {
    if (isBlank(form[key])) limits[key] = `${label} is required.`
    else if (form[key] < 1) limits[key] = 'Enter 1 or more.'
  })
  return { basics, limits, modules: {}, integrations: {} }
}

const RENAMED_MODULES = {
  'Multi-Role RBAC': 'Custom Roles & Permissions',
  'Custom Branding': 'White-Label Branding',
  // Withdrawn. Plans that had it get the new top-tier module instead.
  'API & Webhooks': 'Reports & SLA Analytics',
}

/** Bring a plan saved before the 14-module catalogue up to date. */
export function upgradeSavedPlan(plan) {
  const modules = (plan.enabledModules || []).map((m) => RENAMED_MODULES[m] || m)
  // Older edits stored integration names instead of ids
  const integrations = (plan.enabledIntegrations || []).map(
    (item) => ALL_INTEGRATIONS.find((i) => i.name === item)?.id || item
  )
  // Enterprise always had every integration, but its saved list was incomplete
  if (plan.id === 'plan-enterprise') integrations.push(...PLAN_INTEGRATION_IDS)
  return {
    ...plan,
    enabledModules: [...new Set(modules)],
    enabledIntegrations: [...new Set(integrations)],
  }
}
