import { SLA_HOURS, computeSlaDeadline } from '@/utils/sla'

export const TICKET_STATUSES = [
  'new',
  'assigned',
  'in_progress',
  'approval',
  'jira_dev',
  'resolved',
  'closed',
]

export const STATUS_LABELS = {
  new: 'New',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  approval: 'Code Approval',
  jira_dev: 'In Jira Dev',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const PRIORITIES = ['high', 'medium', 'low']

export const PRIORITY_LABELS = {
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

export const CATEGORIES = ['Bug', 'Query', 'Feature Request']

/**
 * Explicit status transition table keyed by [role][fromStatus] -> allowed toStatuses[].
 */
export const TRANSITION_TABLE = {
  superadmin: {
    new: ['assigned', 'in_progress', 'closed'],
    assigned: ['in_progress', 'new', 'resolved', 'closed'],
    in_progress: ['assigned', 'approval', 'jira_dev', 'resolved', 'closed'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['resolved', 'in_progress'],
    resolved: ['closed', 'assigned'],
    closed: ['assigned'],
  },
  admin: {
    new: ['assigned', 'in_progress', 'closed'],
    assigned: ['in_progress', 'new', 'resolved', 'closed'],
    in_progress: ['assigned', 'approval', 'jira_dev', 'resolved', 'closed'],
    approval: ['in_progress'],
    jira_dev: ['resolved', 'in_progress'],
    resolved: ['closed', 'assigned'],
    closed: ['assigned'],
  },
  manager: {
    new: ['assigned', 'in_progress', 'closed'],
    assigned: ['in_progress', 'new', 'resolved', 'closed'],
    in_progress: ['assigned', 'approval', 'jira_dev', 'resolved', 'closed'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['resolved', 'in_progress'],
    resolved: ['closed', 'assigned'],
    closed: ['assigned'],
  },
  tl: {
    new: ['assigned', 'in_progress', 'closed'],
    assigned: ['in_progress', 'new', 'resolved', 'closed'],
    in_progress: ['assigned', 'approval', 'jira_dev', 'resolved', 'closed'],
    approval: ['jira_dev', 'in_progress'],
    jira_dev: ['resolved', 'in_progress'],
    resolved: ['closed', 'assigned'],
    closed: ['assigned'],
  },
  agent: {
    new: [],
    assigned: ['in_progress'],
    in_progress: ['approval', 'resolved'],
    approval: [],
    jira_dev: ['resolved', 'in_progress'],
    resolved: [],
    closed: [],
  },
  customer: {
    new: [],
    assigned: [],
    in_progress: [],
    approval: [],
    jira_dev: [],
    resolved: ['assigned'],
    closed: ['assigned'],
  },
}

/**
 * Check whether a user with `role` can transition a ticket from `from` to `to`.
 * @param {string} role
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canTransition(role, from, to) {
  if (!role || !from || !to) return false
  if (from === to) return false
  const roleTable = TRANSITION_TABLE[role]
  if (!roleTable) return false
  const allowed = roleTable[from] || []
  return allowed.includes(to)
}

/**
 * Return all allowed next statuses for a given role and current status.
 * @param {string} role
 * @param {string} from
 * @returns {string[]}
 */
export function getAllowedNextStatuses(role, from) {
  return TRANSITION_TABLE[role]?.[from] || []
}

/**
 * Provide a clear human-readable explanation when a status transition is blocked.
 * @param {string} role
 * @param {string} from
 * @param {string} to
 * @returns {string}
 */
export function getTransitionError(role, from, to) {
  if (from === to) return 'Ticket is already in that status.'
  if (role === 'agent') {
    if (from === 'new') return 'Unassigned tickets must be assigned by a Manager or Team Lead first.'
    if (from === 'assigned' && to === 'resolved') return 'Start working on the ticket (In Progress) before resolving it.'
    if (from === 'approval') return 'Only Managers or Team Leads can approve or reject code change requests.'
    if (to === 'jira_dev') return 'Only Managers or Team Leads can approve and push changes to Jira.'
  }
  if (role === 'customer') {
    return 'Customers can only reopen resolved or closed tickets.'
  }
  return `Cannot move ticket from ${STATUS_LABELS[from] || from} to ${STATUS_LABELS[to] || to} as ${role}.`
}

/**
 * Compute open ticket load per agent in a company.
 * @param {Array} users
 * @param {Array} tickets
 * @param {string} companyId
 * @returns {Array<{ agent: object, openCount: number }>}
 */
export function getAgentLoads(users, tickets, companyId) {
  const activeAgents = users.filter(
    (u) => u.companyId === companyId && u.role === 'agent' && u.status === 'active'
  )
  return activeAgents
    .map((agent) => {
      const openCount = tickets.filter(
        (t) =>
          t.companyId === companyId &&
          t.assigneeId === agent.id &&
          !['resolved', 'closed'].includes(t.status)
      ).length
      return { agent, openCount }
    })
    .sort((a, b) => a.openCount - b.openCount)
}

/**
 * Route a ticket based on priority:
 * - High -> Manager/TL queue (assigneeId stays null in queue for manager/tl pickup, or routes to manager/tl pool)
 * - Medium / Low -> auto-routes to lowest-load active agent if autoAssign is requested
 * @param {{ priority: string, companyId: string, users: Array, tickets: Array, autoAssignLowMedium?: boolean }} params
 */
export function routeTicket({ priority, companyId, users, tickets, autoAssignLowMedium = false }) {
  if (priority === 'high') {
    return {
      queue: 'manager_tl',
      assigneeId: null,
      status: 'new',
      note: 'Routed to Manager / Team Lead high-priority queue.',
    }
  }

  if (autoAssignLowMedium) {
    const loads = getAgentLoads(users, tickets, companyId)
    if (loads.length > 0) {
      const chosen = loads[0].agent
      return {
        queue: 'agent',
        assigneeId: chosen.id,
        status: 'assigned',
        note: `Auto-assigned to ${chosen.name} (lowest active workload).`,
      }
    }
  }

  return {
    queue: 'agent',
    assigneeId: null,
    status: 'new',
    note: 'Added to standard triage queue for agent assignment.',
  }
}

export const ticketService = {
  SLA_HOURS,
  computeSlaDeadline,
  canTransition,
  getAllowedNextStatuses,
  getTransitionError,
  getAgentLoads,
  routeTicket,
}
