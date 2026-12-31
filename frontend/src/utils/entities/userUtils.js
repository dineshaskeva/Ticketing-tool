import {
  DEFAULT_ROLE_MATRIX,
  MATRIX_ROLES,
  ROLE_CAPABILITIES,
  SEED_ACCOUNTS,
  SEED_DEVELOPERS,
  SEED_USERS,
  TEAM_DEPARTMENTS,
} from '@/data/users'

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

export function getTeamDepartments() {
  return TEAM_DEPARTMENTS
}

export function getRoleCapabilities() {
  return ROLE_CAPABILITIES
}

export function getMatrixRoles() {
  return MATRIX_ROLES
}

export function getDefaultRoleMatrix() {
  return DEFAULT_ROLE_MATRIX
}
