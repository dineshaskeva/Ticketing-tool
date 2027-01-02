import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { getIntegrationRequestRows } from '@/utils/entities/integrationUtils'

/** Integration requests of one business, or of every business when no id is given. */
export function useIntegrationRequests(companyId) {
  const requests = useSelector((s) => s.platform.integrationRequests)
  const integrations = useSelector((s) => s.platform.integrations)
  return useMemo(() => {
    const rows = getIntegrationRequestRows(requests, integrations)
    return companyId ? rows.filter((row) => row.tenantId === companyId) : rows
  }, [requests, integrations, companyId])
}
