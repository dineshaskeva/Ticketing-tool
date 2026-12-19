/**
 * Role-based and per-company-configurable permission definitions.
 */
export const ROLES = ['superadmin', 'admin', 'manager', 'tl', 'agent', 'customer']

export const ROLE_LABELS = {
  superadmin: 'Superadmin',
  admin: 'Company Admin',
  manager: 'Manager',
  tl: 'Team Lead',
  agent: 'Support Agent',
  customer: 'Customer',
}

export const ROLE_HOME_ROUTES = {
  superadmin: '/superadmin',
  admin: '/admin',
  manager: '/manager',
  tl: '/manager',
  agent: '/agent',
  customer: '/customer',
}

export const BASE_PERMISSIONS = {
  // Tickets
  'ticket.create': ['admin', 'manager', 'tl', 'customer'],
  'ticket.assign': ['admin', 'manager', 'tl'],
  'ticket.changePriority': ['manager', 'tl'],
  'ticket.requestPriorityChange': ['agent'],
  'ticket.moveStatus': ['admin', 'manager', 'tl', 'agent'],
  'ticket.resolve': ['admin', 'manager', 'tl', 'agent'],
  'ticket.reopen': ['customer'],
  'ticket.internalNote': ['admin', 'manager', 'tl', 'agent'],
  'ticket.viewAll': ['admin', 'manager', 'tl'],

  // Users
  'user.createManager': ['admin'],
  'user.createTL': ['admin'],
  'user.createAgent': ['admin', 'manager', 'tl'],
  'user.createCustomer': ['admin', 'manager', 'tl'],
  'user.manageTeam': ['admin', 'manager', 'tl'],
  'user.manageCustomers': ['admin', 'manager', 'tl'],

  // Finance
  'finance.platform': ['superadmin'],
  'finance.company': ['admin'],

  // Approvals & Jira
  'approval.request': ['agent'],
  'approval.resolve': ['manager', 'tl'],
  'jira.configure': ['admin', 'manager', 'tl'],
  'jira.push': ['admin', 'manager', 'tl'],

  // Reporting & Audit
  'reports.view': ['admin', 'manager', 'tl'],
  'audit.view': ['admin', 'manager', 'tl'],
  'canned.manage': ['admin', 'manager', 'tl', 'agent'],

  // Superadmin exclusive
  'company.manage': ['superadmin'],
  'leads.manage': ['superadmin'],
  'access.control': ['superadmin'],
}

// Configurable company-level feature rows shown in Superadmin -> Access Control
export const COMPANY_TOGGLEABLE_PERMISSIONS = [
  { key: 'user.createManager', label: 'Can Create Manager' },
  { key: 'reports.view', label: 'Can View Reports' },
  { key: 'jira.configure', label: 'Can Configure Jira' },
  { key: 'user.manageCustomers', label: 'Can Manage Customers' },
]

// Secondary permissions governed by a primary toggleable permission
const LINKED_PERMISSION_PARENT = {
  'user.createCustomer': 'user.manageCustomers',
  'jira.push': 'jira.configure',
}

/**
 * Evaluate whether a role (optionally scoped to a company with overrides) has a permission.
 * @param {string} role
 * @param {string} permission
 * @param {string} [companyId]
 * @param {Record<string, Record<string, boolean>>} [companyOverrides]
 * @returns {boolean}
 */
export function can(role, permission, companyId, companyOverrides) {
  if (!role || !permission) return false
  const allowedRoles = BASE_PERMISSIONS[permission]
  if (!allowedRoles || !allowedRoles.includes(role)) return false

  // Superadmin and customer portal actions aren't gated by company admin feature toggles
  if (role === 'superadmin') return true

  if (companyId && companyOverrides && companyOverrides[companyId]) {
    const matrix = companyOverrides[companyId]
    if (Object.prototype.hasOwnProperty.call(matrix, permission) && matrix[permission] === false) {
      return false
    }
    const parentKey = LINKED_PERMISSION_PARENT[permission]
    if (parentKey && Object.prototype.hasOwnProperty.call(matrix, parentKey) && matrix[parentKey] === false) {
      return false
    }
  }

  return true
}
