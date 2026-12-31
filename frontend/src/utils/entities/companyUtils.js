import { SEED_COMPANIES } from '@/data/companies'

export function getSeedCompanies() {
  return SEED_COMPANIES
}

export function findSeedCompanyById(companyId) {
  return SEED_COMPANIES.find((c) => c.id === companyId) || null
}

export function getActiveSeedCompanies() {
  return SEED_COMPANIES.filter((c) => c.status === 'active')
}
