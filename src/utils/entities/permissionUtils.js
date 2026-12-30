import { SEED_COMPANY_PERMISSIONS } from '@/data/permissions'

export function getSeedCompanyPermissions() {
  return SEED_COMPANY_PERMISSIONS
}

export function getSeedPermissionsForCompany(companyId) {
  return SEED_COMPANY_PERMISSIONS[companyId] || null
}
