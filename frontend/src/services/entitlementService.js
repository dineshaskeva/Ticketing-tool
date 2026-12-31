import { getTrialStatus } from '@/services/tenantService'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'

const DEFAULT_TICKETING_MODULES = getDefaultTicketingModules()

/**
 * Centralized Feature Entitlement & Quota Enforcement Service.
 * Single source of truth: the `platform` slice (plans + tenants), passed in as the first argument.
 */
export function getTenantEntitlements(platform, companyId) {
  if (!companyId || companyId === 'platform' || companyId === 'internal') {
    return {
      isActive: true,
      isTrial: false,
      isExpired: false,
      isSuspended: false,
      plan: null,
      enabledModules: [...DEFAULT_TICKETING_MODULES],
      quotas: {
        maxAgents: Infinity,
        maxTicketsPerMonth: Infinity,
        maxDepartments: Infinity,
        maxQueues: Infinity,
        maxMessagesPerMonth: Infinity,
      },
    }
  }

  const { tenants, plans } = platform
  const tenant = tenants.find((t) => t.id === companyId) || null
  if (!tenant) {
    return {
      isActive: false,
      isTrial: false,
      isExpired: false,
      isSuspended: false,
      plan: null,
      enabledModules: [],
      quotas: { maxAgents: 0, maxTicketsPerMonth: 0, maxDepartments: 0, maxQueues: 0, maxMessagesPerMonth: 0 },
    }
  }

  const plan = plans.find((p) => p.id === tenant.planId) || plans[0] || null
  const trial = getTrialStatus(tenant)
  const isSuspended = tenant.status === 'suspended'

  if (isSuspended || trial.isExpired) {
    return {
      isActive: false,
      isTrial: trial.isTrial,
      isExpired: trial.isExpired,
      isSuspended,
      plan,
      enabledModules: [],
      quotas: {
        maxAgents: plan?.maxAgents || tenant.maxAgents || 0,
        maxTicketsPerMonth: plan?.maxTicketsPerMonth || tenant.maxTicketsPerMonth || 0,
        maxDepartments: plan?.maxDepartments || tenant.maxDepartments || 0,
        maxQueues: plan?.maxQueues || tenant.maxQueues || 0,
        maxMessagesPerMonth: plan?.maxMessagesPerMonth || tenant.maxMessagesPerMonth || 0,
      },
    }
  }

  // Active 14-day free trial grants complete access to all trial-eligible features
  const enabledModules = trial.isTrial
    ? [...DEFAULT_TICKETING_MODULES]
    : [...(plan?.enabledModules || [])]

  return {
    isActive: true,
    isTrial: trial.isTrial,
    isExpired: false,
    isSuspended: false,
    plan,
    enabledModules,
    quotas: {
      maxAgents: plan?.maxAgents || tenant.maxAgents || 15,
      maxTicketsPerMonth: plan?.maxTicketsPerMonth || tenant.maxTicketsPerMonth || 1000,
      maxDepartments: plan?.maxDepartments || tenant.maxDepartments || 5,
      maxQueues: plan?.maxQueues || tenant.maxQueues || 5,
      maxMessagesPerMonth: plan?.maxMessagesPerMonth || tenant.maxMessagesPerMonth || 5000,
    },
  }
}

export function hasFeatureEntitlement(platform, companyId, moduleName) {
  if (!moduleName) return true
  const ent = getTenantEntitlements(platform, companyId)
  if (!ent.isActive) return false
  return ent.enabledModules.includes(moduleName)
}

export function checkQuota(platform, companyId, resourceType, currentCount) {
  const ent = getTenantEntitlements(platform, companyId)
  if (ent.isSuspended) {
    return { allowed: false, reason: 'Organization account is suspended.' }
  }
  if (ent.isExpired) {
    return { allowed: false, reason: '14-day free trial has expired. Please upgrade your plan.' }
  }
  const map = {
    agents: ent.quotas.maxAgents,
    tickets: ent.quotas.maxTicketsPerMonth,
    departments: ent.quotas.maxDepartments,
    queues: ent.quotas.maxQueues,
    messages: ent.quotas.maxMessagesPerMonth,
  }
  const limit = map[resourceType] ?? Infinity
  if (currentCount >= limit) {
    return {
      allowed: false,
      reason: `Plan quota reached (${currentCount}/${limit} ${resourceType} on ${ent.plan?.name || 'current'} plan).`,
    }
  }
  return { allowed: true, limit }
}

export const entitlementService = {
  getTenantEntitlements,
  hasFeatureEntitlement,
  checkQuota,
}
