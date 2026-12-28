/**
 * Role-based and per-company-configurable permission definitions
 * for ASKEVA Ticketing Tool workspaces.
 */
export const ROLES = [
  'SUPER_ADMIN',
  'BUSINESS_OWNER',
  'MANAGER',
  'L1_AGENT',
  'L2_AGENT',
  'CUSTOMER',
  'PLATFORM_SUPPORT',
  'INTERNAL_SUPPORT',
  'INTERNAL_SUPPORT_MANAGER',
  'INTERNAL_SUPPORT_L1',
  'INTERNAL_SUPPORT_L2',
]

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  BUSINESS_OWNER: 'Business Owner',
  MANAGER: 'Manager',
  L1_AGENT: 'L1 Support Agent',
  L2_AGENT: 'L2 Support Agent',
  CUSTOMER: 'Customer',
  PLATFORM_SUPPORT: 'Platform Support',
  INTERNAL_SUPPORT: 'Internal Support',
  INTERNAL_SUPPORT_MANAGER: 'Internal Support Manager',
  INTERNAL_SUPPORT_L1: 'Internal Support L1',
  INTERNAL_SUPPORT_L2: 'Internal Support L2',
}

export const DEMO_PERSONAS = [
  { key: 'SUPER_ADMIN', role: 'SUPER_ADMIN', label: 'Super Admin' },
  { key: 'BUSINESS_OWNER', role: 'BUSINESS_OWNER', label: 'Business Owner' },
  { key: 'MANAGER', role: 'MANAGER', label: 'Manager' },
  { key: 'L1_AGENT', role: 'L1_AGENT', tier: 'L1', label: 'L1 Support Agent' },
  { key: 'L2_AGENT', role: 'L2_AGENT', tier: 'L2', label: 'L2 Support Agent' },
  { key: 'CUSTOMER', role: 'CUSTOMER', label: 'Customer Portal' },
  { key: 'PLATFORM_SUPPORT', role: 'PLATFORM_SUPPORT', label: 'Platform Support' },
  { key: 'INTERNAL_SUPPORT', role: 'INTERNAL_SUPPORT', label: 'Internal Support' },
  { key: 'INTERNAL_SUPPORT_MANAGER', role: 'INTERNAL_SUPPORT_MANAGER', label: 'Internal Mgr' },
  { key: 'INTERNAL_SUPPORT_L1', role: 'INTERNAL_SUPPORT_L1', label: 'Internal L1' },
  { key: 'INTERNAL_SUPPORT_L2', role: 'INTERNAL_SUPPORT_L2', label: 'Internal L2' },
]

/**
 * Normalize any legacy role string from older storage sessions into the canonical roles.
 */
export function normalizeRole(role, tier = null) {
  if (!role) return null
  if (ROLES.includes(role)) return role
  const r = String(role).toLowerCase()
  if (r === 'superadmin') return 'SUPER_ADMIN'
  if (r === 'admin') return 'BUSINESS_OWNER'
  if (r === 'manager' || r === 'tl') return 'MANAGER'
  if (r === 'agent') return tier === 'L1' ? 'L1_AGENT' : 'L2_AGENT'
  if (r === 'customer') return 'CUSTOMER'
  return null
}

export function isAgentRole(role) {
  return role === 'L1_AGENT' || role === 'L2_AGENT'
}

export function isInternalSupportRole(role) {
  return [
    'INTERNAL_SUPPORT',
    'INTERNAL_SUPPORT_MANAGER',
    'INTERNAL_SUPPORT_L1',
    'INTERNAL_SUPPORT_L2',
  ].includes(role)
}

export function isStaffRole(role) {
  return ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'].includes(role)
}

/**
 * Display-friendly role label.
 */
export function getRoleLabel(user) {
  if (!user) return ''
  const canonical = normalizeRole(user.role, user.tier)
  return ROLE_LABELS[canonical] || user.role
}

export const getUserRoleLabel = getRoleLabel

export const ROLE_HOME_ROUTES = {
  SUPER_ADMIN: '/superadmin',
  BUSINESS_OWNER: '/owner',
  MANAGER: '/manager',
  L1_AGENT: '/l1',
  L2_AGENT: '/l2',
  CUSTOMER: '/portal/tickets',
  PLATFORM_SUPPORT: '/platform-support',
  INTERNAL_SUPPORT: '/internal/support',
  INTERNAL_SUPPORT_MANAGER: '/internal/manager',
  INTERNAL_SUPPORT_L1: '/internal/l1',
  INTERNAL_SUPPORT_L2: '/internal/l2',
}

export const BASE_PERMISSIONS = {
  // SaaS Tenant Tickets
  'ticket.create': ['BUSINESS_OWNER', 'MANAGER', 'CUSTOMER'],
  'ticket.assign': ['BUSINESS_OWNER', 'MANAGER'],
  'ticket.changePriority': ['MANAGER'],
  'ticket.requestPriorityChange': ['L1_AGENT', 'L2_AGENT'],
  'ticket.moveStatus': ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'],
  'ticket.resolve': ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'],
  'ticket.escalate.request': ['L2_AGENT'],
  'ticket.handoff.request': ['L1_AGENT'],
  'ticket.escalate.approve': ['MANAGER'],
  'ticket.reopen': ['CUSTOMER'],
  'ticket.internalNote': ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'],
  'ticket.viewAll': ['BUSINESS_OWNER', 'MANAGER'],
  'ticket.settings': ['BUSINESS_OWNER', 'MANAGER'],
  'ticket.macros': ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'],

  // Users & Team
  'user.createManager': ['BUSINESS_OWNER'],
  'user.createAgent': ['BUSINESS_OWNER', 'MANAGER'],
  'user.createCustomer': ['BUSINESS_OWNER', 'MANAGER'],
  'user.manageTeam': ['BUSINESS_OWNER', 'MANAGER'],
  'user.manageCustomers': ['BUSINESS_OWNER', 'MANAGER'],

  // Finance & Subscriptions
  'finance.platform': ['SUPER_ADMIN'],
  'finance.company': ['BUSINESS_OWNER'],
  'subscription.manage': ['BUSINESS_OWNER'],
  'subscription.approve': ['SUPER_ADMIN'],

  // Approvals (Manager only, not Agents)
  'approval.request': ['L2_AGENT'],
  'approval.resolve': ['MANAGER'],

  // Reporting & Audit
  'reports.view': ['BUSINESS_OWNER', 'MANAGER'],
  'audit.view': ['SUPER_ADMIN', 'BUSINESS_OWNER', 'MANAGER'],
  'canned.manage': ['BUSINESS_OWNER', 'MANAGER', 'L1_AGENT', 'L2_AGENT'],

  // ASKEVA Platform Support (Software Support only)
  'platformSupport.create': ['BUSINESS_OWNER'],
  'platformSupport.manage': ['SUPER_ADMIN', 'PLATFORM_SUPPORT'],

  // ASKEVA Internal Support (Other ASKEVA Products/Websites)
  'internalSupport.manageTeam': ['SUPER_ADMIN', 'INTERNAL_SUPPORT_MANAGER'],
  'internalSupport.manageProducts': ['INTERNAL_SUPPORT_MANAGER'],
  'internalSupport.manageCustomers': ['INTERNAL_SUPPORT_MANAGER'],
  'internalSupport.assign': ['INTERNAL_SUPPORT_MANAGER'],
  'internalSupport.escalate.approve': ['INTERNAL_SUPPORT_MANAGER'],
  'internalSupport.escalate.request': ['INTERNAL_SUPPORT_L1'],
  'internalSupport.workL1': ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT_L1'],
  'internalSupport.workL2': ['INTERNAL_SUPPORT_MANAGER', 'INTERNAL_SUPPORT_L2'],

  // Super Admin exclusive
  'company.manage': ['SUPER_ADMIN'],
  'leads.manage': ['SUPER_ADMIN'],
  'access.control': ['SUPER_ADMIN'],
}

// Configurable company-level feature rows shown in Super Admin -> Access Control
export const COMPANY_TOGGLEABLE_PERMISSIONS = [
  { key: 'user.createManager', label: 'Can Create Manager' },
  { key: 'reports.view', label: 'Can View Reports' },
  { key: 'user.manageCustomers', label: 'Can Manage Customers' },
]

// Secondary permissions governed by a primary toggleable permission
const LINKED_PERMISSION_PARENT = {
  'user.createCustomer': 'user.manageCustomers',
}

/**
 * Evaluate whether a role (optionally scoped to a company with overrides) has a permission.
 */
export function can(role, permission, companyId, companyOverrides) {
  const canonicalRole = normalizeRole(role)
  if (!canonicalRole || !permission) return false
  const allowedRoles = BASE_PERMISSIONS[permission]
  if (!allowedRoles || !allowedRoles.includes(canonicalRole)) return false

  if (canonicalRole === 'SUPER_ADMIN') return true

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
