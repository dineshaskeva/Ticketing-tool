import {
  DEFAULT_INTEGRATION_TAGS,
  INTEGRATION_CATEGORY_META,
  INTEGRATION_FIELD_LABELS,
} from '@/data/integrations'

/** Integrations the business owners connect. All others belong to the ASKEVA platform. */
export const BUSINESS_CATEGORY = 'communication'

export function getIntegrationFieldLabels() {
  return INTEGRATION_FIELD_LABELS
}

export function getIntegrationSubtitle(item) {
  return item.section || item.subtitle || INTEGRATION_CATEGORY_META[item.category]?.subtitle || 'Integration'
}

export function getIntegrationTags(item) {
  if (item.tags?.length) return item.tags
  return DEFAULT_INTEGRATION_TAGS[item.id] || [INTEGRATION_CATEGORY_META[item.category]?.label || 'Integration']
}

export const isSameIntegration = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase()

/** Can this business use the integration? `entitlement` comes from getTenantEntitlements. */
export function isIntegrationIncluded(item, entitlement, tenant) {
  if (!entitlement?.isActive) return false
  if (entitlement.isTrial || entitlement.plan?.id === 'plan-enterprise') return true
  if (tenant?.approvedIntegrations?.some((name) => isSameIntegration(name, item.name))) return true
  if (Array.isArray(entitlement.plan?.enabledIntegrations)) return entitlement.plan.enabledIntegrations.includes(item.id)
  return item.id === 'int-gmail'
}

const REQUEST_STATUS = {
  pending: { status: 'Pending Approval', tone: 'amber' },
  approved: { status: 'Approved', tone: 'emerald' },
  rejected: { status: 'Rejected', tone: 'rose' },
}

/** Integration requests as table rows. `needsSetup`: approved, but ASKEVA has not added the integration yet. */
export function getIntegrationRequestRows(requests = [], integrations = []) {
  return requests.map((req) => {
    const exists = integrations.some((i) => i.category === BUSINESS_CATEGORY && isSameIntegration(i.name, req.integrationName))
    const needsSetup = req.status === 'approved' && Boolean(req.isCustom) && !exists
    const stage = {
      pending: 'Waiting for ASKEVA to review',
      approved: exists ? 'Ready to connect' : needsSetup ? 'ASKEVA is setting it up' : 'No longer offered',
      rejected: 'Closed',
    }[req.status]
    return {
      id: req.id,
      tenantId: req.tenantId,
      business: req.businessName,
      owner: req.ownerName,
      integrationId: req.integrationId,
      integration: req.integrationName,
      isCustom: Boolean(req.isCustom),
      notes: req.notes,
      remarks: req.remarks,
      date: req.createdAt,
      reviewedAt: req.reviewedAt,
      state: req.status,
      exists,
      needsSetup,
      stage,
      ...REQUEST_STATUS[req.status],
    }
  })
}
