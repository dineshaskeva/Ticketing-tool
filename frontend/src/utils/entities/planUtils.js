import { getDefaultIntegrations, getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import { getCoreModules } from '@/utils/entities/subscriptionUtils'

const ALL_MODULES = getDefaultTicketingModules()
const ALL_INTEGRATIONS = getDefaultIntegrations()

/** Integrations a plan can include. Plans store their ids. */
const PLAN_INTEGRATIONS = ALL_INTEGRATIONS.filter((i) => i.category === 'communication')
const PLAN_INTEGRATION_IDS = PLAN_INTEGRATIONS.map((i) => i.id)

export const PLAN_STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export const PLAN_PRICE_FIELDS = [
  { key: 'monthlyPrice', label: 'Monthly Price (INR)' },
  { key: 'annualPrice', label: 'Annual Price (INR)' },
]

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
  annualSavePercent: null,
  status: 'active',
  maxAgents: 10,
  maxDepartments: 3,
  maxQueues: 3,
  maxTicketsPerMonth: 500,
  maxMessagesPerMonth: 2000,
  enabledModules: getCoreModules(),
  enabledIntegrations: ['int-biz-razorpay'],
}

export function getPlanSavePercent(plan) {
  if (plan?.annualSavePercent !== null && plan?.annualSavePercent !== undefined && plan?.annualSavePercent !== '') {
    return Math.max(0, Math.min(100, Number(plan.annualSavePercent) || 0))
  }
  const monthly = Number(plan?.monthlyPrice) || 0
  const annual = Number(plan?.annualPrice) || 0
  if (monthly <= 0 || annual <= 0 || annual >= monthly * 12) return 0
  return Math.round((1 - annual / (monthly * 12)) * 100)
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
    enabledIntegrations: [...form.enabledIntegrations, ...hidden],
  }
}

const isBlank = (value) => value === null || value === undefined || value === ''

/** Error messages by step, then by field. A step without errors is an empty object. */
export function validatePlanForm(form, otherPlans = []) {
  const basics = {}
  const limits = {}
  const name = form.name.trim().toLowerCase()

  if (!name) basics.name = 'Plan name is required.'
  else if (otherPlans.some((p) => p.name.trim().toLowerCase() === name)) {
    basics.name = 'Another plan already uses this name.'
  }
  PLAN_PRICE_FIELDS.forEach(({ key, label }) => {
    if (isBlank(form[key])) basics[key] = `${label} is required.`
    else if (form[key] < 0) basics[key] = 'Price cannot be negative.'
  })
  if (!isBlank(form.annualSavePercent) && (form.annualSavePercent < 0 || form.annualSavePercent > 100)) {
    basics.annualSavePercent = 'Enter a percentage between 0 and 100.'
  }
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
