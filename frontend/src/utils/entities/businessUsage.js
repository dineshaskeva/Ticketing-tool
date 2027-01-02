import dayjs from 'dayjs'
import { getUsagePercent } from '@/components/elements/UsageMeter'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { countTicketsThisMonth } from '@/utils/entities/ticketUtils'

const USAGE_STATUSES = {
  // Not green, so it does not look like the Active subscription tag
  healthy: { label: 'Healthy', tone: 'violet' },
  half: { label: 'Half Limit Reached', tone: 'amber' },
  reached: { label: 'Limit Reached', tone: 'rose' },
}

/** What one business uses of its plan. Tickets and messages count this calendar month only. */
export function getBusinessUsage(tenant, { plans, users, tickets, messages }) {
  const plan = plans.find((p) => p.id === tenant.planId)
  const isThisMonth = (item) => item.companyId === tenant.id && dayjs(item.createdAt).isSame(dayjs(), 'month')
  const isRealMessage = (m) => m.type !== 'system' && m.senderId !== 'system' && !m.isInternal
  const agents = users.filter(
    (u) => u.companyId === tenant.id && u.status === 'active' && isAgentRole(normalizeRole(u.role, u.tier))
  )

  const makeLimit = (label, used, limitKey, fallback) => {
    const limit = plan?.[limitKey] || tenant[limitKey] || fallback
    return { label, used, limit }
  }
  return {
    tickets: makeLimit('Tickets', countTicketsThisMonth(tickets, tenant.id), 'maxTicketsPerMonth', 1000),
    messages: makeLimit(
      'Messages',
      messages.filter((m) => isThisMonth(m) && isRealMessage(m)).length,
      'maxMessagesPerMonth',
      5000
    ),
    agents: makeLimit('Agents', agents.length, 'maxAgents', 15),
    departments: makeLimit('Departments', tenant.departmentsUsed || 0, 'maxDepartments', 5),
    queues: makeLimit('Queues', tenant.queuesUsed || 0, 'maxQueues', 5),
  }
}

/** Status of the monthly usage: the higher of tickets and messages decides it. */
export function getUsageStatus({ tickets, messages }) {
  const percent = Math.max(
    getUsagePercent(tickets.used, tickets.limit),
    getUsagePercent(messages.used, messages.limit)
  )
  const key = percent >= 100 ? 'reached' : percent >= 50 ? 'half' : 'healthy'
  const isBarelyUsed = percent === 0 && (tickets.used > 0 || messages.used > 0)
  return { key, percentText: isBarelyUsed ? '<1%' : `${percent}%`, ...USAGE_STATUSES[key] }
}
