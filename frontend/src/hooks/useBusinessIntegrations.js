import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { getTenantEntitlements } from '@/services/entitlementService'
import { BUSINESS_CATEGORY, isIntegrationIncluded, isSameIntegration } from '@/utils/entities/integrationUtils'

/**
 * Integrations the signed-in business can connect or request.
 * `access` is null when it is usable, 'pending' while a request is open, and 'locked' otherwise.
 */
export function useBusinessIntegrations() {
  const companyId = useSelector((s) => s.auth.currentUser?.companyId)
  const platform = useSelector((s) => s.platform)
  return useMemo(() => {
    const entitlement = getTenantEntitlements(platform, companyId)
    const tenant = platform.tenants.find((t) => t.id === companyId)
    const pending = (platform.integrationRequests || []).filter((r) => r.tenantId === companyId && r.status === 'pending')
    const integrations = platform.integrations
      .filter((item) => item.category === BUSINESS_CATEGORY)
      .map((item) => {
        if (isIntegrationIncluded(item, entitlement, tenant)) return { ...item, access: null }
        return { ...item, access: pending.some((r) => isSameIntegration(r.integrationName, item.name)) ? 'pending' : 'locked' }
      })
    return { entitlement, integrations }
  }, [platform, companyId])
}
