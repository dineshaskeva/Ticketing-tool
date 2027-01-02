import dayjs from 'dayjs'

export const TRIAL_DURATION_DAYS = 14

/**
 * Retrieve the tenant record for a given company/tenant ID.
 */
export function getTenantById(platform, tenantId) {
  if (!tenantId || tenantId === 'platform') return null
  return platform.tenants.find((t) => t.id === tenantId) || null
}

/**
 * Enforce tenant isolation in frontend queries/actions.
 */
export function isSameTenant(actor, targetCompanyId) {
  if (!actor) return false
  if (actor.role === 'SUPER_ADMIN') return true
  return Boolean(actor.companyId && targetCompanyId && actor.companyId === targetCompanyId)
}

/**
 * Compute 14-day free trial status for a tenant.
 */
export function getTrialStatus(tenant) {
  if (!tenant) {
    return { isTrial: false, isExpired: false, daysRemaining: 0, trialEndsAt: null }
  }
  const isTrial = tenant.status === 'trial'
  const endsAtMs = tenant.trialEndsAt
    ? new Date(tenant.trialEndsAt).getTime()
    : tenant.joinedAt
    ? new Date(tenant.joinedAt).getTime() + TRIAL_DURATION_DAYS * 86400000
    : Date.now()
  const diffMs = endsAtMs - Date.now()
  const daysRemaining = Math.max(0, Math.ceil(diffMs / 86400000))
  return {
    isTrial,
    isExpired: isTrial && diffMs <= 0,
    daysRemaining,
    trialEndsAt: new Date(endsAtMs).toISOString(),
  }
}

/**
 * For a business on a plan the Super Admin has deactivated: the last day it can use the plan, and if that has passed.
 * Returns null when the plan is still offered. Trials are free, so they are never affected.
 */
export function getPlanClosure(tenant, plan) {
  if (plan?.status !== 'inactive' || tenant.status !== 'active') return null
  const endDate = tenant.renewalDate || null
  return { endDate, isOver: Boolean(endDate) && dayjs(endDate).isBefore(dayjs(), 'day') }
}

/** Length of a billing cycle in days. */
export const getCycleDays = (billingCycle) => (billingCycle === 'Annual' ? 365 : 30)

/** End date after a renewal. Days still left are kept; a plan that has ended starts again today. */
export function getRenewedUntil(renewalDate, billingCycle) {
  const today = dayjs().startOf('day')
  const end = renewalDate ? dayjs(renewalDate.slice(0, 10)) : today
  return (end.isBefore(today) ? today : end).add(getCycleDays(billingCycle), 'day').format('YYYY-MM-DD')
}

/** Label and badge colour of an account's status. `plan` is the plan it is on. */
export function getAccountStatus(tenant, trial, plan) {
  if (getPlanClosure(tenant, plan)?.isOver) return { tone: 'rose', label: 'Plan Deactivated' }
  if (trial.isExpired) return { tone: 'amber', label: 'Expired Trial' }
  if (tenant.status === 'trial') return { tone: 'sky', label: 'Trial' }
  if (tenant.status === 'suspended') return { tone: 'rose', label: 'Suspended' }
  if (tenant.status === 'pending') return { tone: 'amber', label: 'Pending' }
  return { tone: 'emerald', label: 'Active' }
}

export const tenantService = {
  TRIAL_DURATION_DAYS,
  getTenantById,
  isSameTenant,
  getTrialStatus,
}
