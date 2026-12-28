import { usePlatformStore } from '@/store/platformStore'

export const TRIAL_DURATION_DAYS = 14

/**
 * Retrieve the tenant record for a given company/tenant ID.
 */
export function getTenantById(tenantId) {
  if (!tenantId || tenantId === 'platform') return null
  return usePlatformStore.getState().tenants.find((t) => t.id === tenantId) || null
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

export const tenantService = {
  TRIAL_DURATION_DAYS,
  getTenantById,
  isSameTenant,
  getTrialStatus,
}
