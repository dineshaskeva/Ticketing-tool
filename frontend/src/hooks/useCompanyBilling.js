import { useMemo } from 'react'
import { useSelector } from 'react-redux'
import { getCompanyBilling } from '@/utils/entities/billingUtils'

/** Plan requests, invoices, payments and billing history of the signed-in user's business. */
export function useCompanyBilling() {
  const companyId = useSelector((s) => s.auth.currentUser?.companyId)
  const platform = useSelector((s) => s.platform)
  return useMemo(() => getCompanyBilling(platform, companyId), [platform, companyId])
}

/** The same for every business, for the Super Admin. */
export function usePlatformBilling() {
  const platform = useSelector((s) => s.platform)
  return useMemo(() => getCompanyBilling(platform), [platform])
}
