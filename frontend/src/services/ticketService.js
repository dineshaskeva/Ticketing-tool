import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { SLA_HOURS, computeSlaDeadline } from '@/utils/domain/sla'

/**
 * Priority-to-agent-tier routing map (single source of truth).
 * Critical/High -> L1 agents; Medium/Low -> L2 agents.
 */
export const PRIORITY_TIER = {
  critical: 'L1',
  high: 'L1',
  medium: 'L2',
  low: 'L2',
}

export const TICKET_STATUSES = [
  'new',
  'assigned',
  'in_progress',
  'on_hold',
  'approval',
  'jira_dev',
  'resolved',
  'closed',
]

export const STATUS_LABELS = {
  new: 'New',
  assigned: 'To Do',
  in_progress: 'In Progress',
  on_hold: 'On Hold',
  approval: 'Approval Pending',
  jira_dev: 'Escalated',
  resolved: 'Review',
  closed: 'Complete',
  cancelled: 'Cancelled',
}

export const STATUS_GROUPS = {
  new: 'Open',
  assigned: 'Open',
  in_progress: 'Open',
  on_hold: 'On Hold',
  approval: 'Open',
  jira_dev: 'Open',
  resolved: 'Open',
  closed: 'Closed',
  cancelled: 'Closed',
}

export const PRIORITIES = ['critical', 'high', 'medium', 'low']

export const PRIORITY_LABELS = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

export const SOURCES = ['web', 'phone', 'whatsapp', 'email']

export const SOURCE_LABELS = {
  web: 'Web Portal',
  phone: 'Phone',
  whatsapp: 'WhatsApp',
  email: 'Email',
}

export const CATEGORIES = ['Bug', 'Query', 'Feature Request', 'Billing']

export const TRANSITION_TABLE = {
  SUPER_ADMIN: {
    new: ['assigned', 'in_progress', 'on_hold'],
    assigned: ['in_progress', 'on_hold', 'new'],
    in_progress: ['assigned', 'on_hold', 'approval', 'jira_dev', 'resolved'],
    on_hold: ['in_progress', 'assigned'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['in_progress', 'resolved'],
    resolved: ['closed', 'in_progress'],
    closed: ['in_progress'],
  },
  BUSINESS_OWNER: {
    new: ['assigned', 'in_progress', 'on_hold'],
    assigned: ['in_progress', 'on_hold', 'new'],
    in_progress: ['assigned', 'on_hold', 'approval', 'jira_dev', 'resolved'],
    on_hold: ['in_progress', 'assigned'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['in_progress', 'resolved'],
    resolved: ['in_progress'],
    closed: ['in_progress'],
  },
  MANAGER: {
    new: ['assigned', 'in_progress', 'on_hold'],
    assigned: ['in_progress', 'on_hold', 'new'],
    in_progress: ['assigned', 'on_hold', 'approval', 'jira_dev', 'resolved'],
    on_hold: ['in_progress', 'assigned'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['in_progress', 'resolved'],
    resolved: ['in_progress'],
    closed: ['in_progress'],
  },
  L1_AGENT: {
    new: [],
    assigned: ['in_progress', 'on_hold'],
    in_progress: ['on_hold', 'resolved'],
    on_hold: ['in_progress'],
    approval: [],
    jira_dev: ['in_progress', 'resolved'],
    resolved: [],
    closed: [],
  },
  L2_AGENT: {
    new: [],
    assigned: ['in_progress', 'on_hold'],
    in_progress: ['on_hold', 'approval', 'resolved'],
    on_hold: ['in_progress'],
    approval: [],
    jira_dev: [],
    resolved: [],
    closed: [],
  },
  CUSTOMER: {
    new: [],
    assigned: [],
    in_progress: [],
    on_hold: ['in_progress'],
    approval: [],
    jira_dev: [],
    resolved: ['closed', 'in_progress'],
    closed: ['in_progress'],
  },
}

/**
 * Check whether a user with `role` can transition a ticket from `from` to `to`.
 */
export function canTransition(role, from, to) {
  const canonical = normalizeRole(role)
  if (!canonical || !from || !to) return false
  if (from === to) return false
  const roleTable = TRANSITION_TABLE[canonical]
  if (!roleTable) return false
  const allowed = roleTable[from] || []
  return allowed.includes(to)
}

/**
 * Return all allowed next statuses for a given role and current status.
 */
export function getAllowedNextStatuses(role, from) {
  const canonical = normalizeRole(role)
  return TRANSITION_TABLE[canonical]?.[from] || []
}

/**
 * Provide a clear human-readable explanation when a status transition is blocked.
 */
export function getTransitionError(role, from, to) {
  const canonical = normalizeRole(role)
  if (from === to) return 'Ticket is already in that status.'
  if (to === 'closed' && canonical !== 'CUSTOMER' && canonical !== 'SUPER_ADMIN') {
    return 'Only the customer (approving Review) or Askeva Automation can move a ticket to Complete.'
  }
  if (isAgentRole(canonical)) {
    if (from === 'new') return 'Unassigned tickets must be assigned first.'
    if (from === 'assigned' && to === 'resolved') return 'Start working on the ticket (In Progress) before moving to Review.'
    if (from === 'approval') return 'Waiting for Manager approval on the escalation request.'
    if (to === 'jira_dev') return 'Escalation requires Manager approval first.'
  }
  if (canonical === 'CUSTOMER') {
    return 'Customers can approve or reject fixes in Review, or reply on On Hold/Complete tickets.'
  }
  return `Cannot move ticket from ${STATUS_LABELS[from] || from} to ${STATUS_LABELS[to] || to} as ${canonical}.`
}

/**
 * Compute open ticket load per active agent in a company (excluding On Hold & Closed from active load).
 */
export function getAgentLoads(
  users,
  tickets,
  companyId,
  { tierFilter = null, onlyAvailable = false, branchId = null, department = '' } = {}
) {
  const activeAgents = users.filter((u) => {
    const canonical = normalizeRole(u.role, u.tier)
    if (u.companyId !== companyId || !isAgentRole(canonical) || u.status !== 'active') return false
    const agentTier = u.tier || (canonical === 'L1_AGENT' ? 'L1' : 'L2')
    if (tierFilter && agentTier !== tierFilter) return false
    if (onlyAvailable && (u.availability || 'online') !== 'online') return false
    if (branchId && Array.isArray(u.branchIds) && u.branchIds.length > 0 && !u.branchIds.includes(branchId)) {
      return false
    }
    return true
  })

  return activeAgents
    .map((agent) => {
      const openCount = tickets.filter(
        (t) =>
          t.companyId === companyId &&
          (t.ownerAgentId === agent.id || t.assigneeId === agent.id) &&
          !['resolved', 'closed', 'on_hold'].includes(t.status)
      ).length
      const deptMatch =
        department && Array.isArray(agent.departments) && agent.departments.length > 0
          ? agent.departments.includes(department)
          : true
      return { agent, openCount, deptMatch }
    })
    .sort((a, b) => {
      if (a.deptMatch !== b.deptMatch) return a.deptMatch ? -1 : 1
      return a.openCount - b.openCount
    })
}

/**
 * Flexible Ticket Routing:
 * 1. Branch-scoped + Department-preferred eligible agents
 * 2. Respects PRIORITY_TIER and capacityLimit
 * 3. Keeps unassigned when manual or no eligible agent exists
 */
export function routeTicket({
  priority,
  companyId,
  users,
  tickets,
  branchId = null,
  department = '',
  priorityTierMap = PRIORITY_TIER,
  capacityLimit = 6,
  autoAssign = true,
}) {
  const targetTier = priorityTierMap[priority] || 'L2'

  if (autoAssign) {
    const candidates = getAgentLoads(users, tickets, companyId, {
      tierFilter: targetTier,
      onlyAvailable: true,
      branchId,
      department,
    }).filter((entry) => entry.openCount < capacityLimit)

    if (candidates.length > 0) {
      const chosen = candidates[0].agent
      return {
        queue: branchId ? `branch_${branchId}_tier_${targetTier}` : `tier_${targetTier}`,
        targetTier,
        assigneeId: chosen.id,
        ownerAgentId: chosen.id,
        status: 'assigned',
        unassignedReason: null,
        note: `Auto-assigned by ${priority.toUpperCase()} -> ${targetTier} rule to ${chosen.name} (${candidates[0].openCount} active).`,
      }
    }
  }

  return {
    queue: branchId ? `branch_${branchId}_manager_queue` : 'manager_queue',
    targetTier,
    assigneeId: null,
    ownerAgentId: null,
    status: 'new',
    unassignedReason: `No available ${targetTier} agent under capacity (${capacityLimit})`,
    note: `Queued for Manager triage — no free ${targetTier} agent available.`,
  }
}

/**
 * Render notification template variables safely.
 */
export function renderTemplate(template = '', vars = {}) {
  return String(template)
    .replace(/\{\{ticket_id\}\}/g, vars.ticket_id || '')
    .replace(/\{\{customer_name\}\}/g, vars.customer_name || 'Customer')
    .replace(/\{\{agent_name\}\}/g, vars.agent_name || 'Support Team')
    .replace(/\{\{approve_link\}\}/g, vars.approve_link || '')
}

export const ticketService = {
  PRIORITY_TIER,
  SLA_HOURS,
  computeSlaDeadline,
  canTransition,
  getAllowedNextStatuses,
  getTransitionError,
  getAgentLoads,
  routeTicket,
  renderTemplate,
}
