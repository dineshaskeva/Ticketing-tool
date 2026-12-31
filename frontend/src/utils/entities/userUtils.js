import { SEED_ACCOUNTS, SEED_DEVELOPERS, SEED_USERS } from '@/data/users'

export function getSeedUsers() {
  return SEED_USERS
}

export function findSeedUserById(userId) {
  return SEED_USERS.find((u) => u.id === userId) || null
}

export function getSeedUsersByCompany(companyId) {
  return SEED_USERS.filter((u) => u.companyId === companyId)
}

export function getSeedAccounts() {
  return SEED_ACCOUNTS
}

export function getSeedDevelopers() {
  return SEED_DEVELOPERS
}
