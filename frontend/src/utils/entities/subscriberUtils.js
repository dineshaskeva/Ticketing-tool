import dayjs from 'dayjs'
import { getUsagePercent } from '@/components/elements/UsageMeter'
import { getTrialStatus, TRIAL_DURATION_DAYS } from '@/services/tenantService'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

/** Start, end and progress of the current plan or trial. `tone`: ok, soon (last week) or over. */
function getPeriod(tenant, trial) {
  const start = trial.isTrial
    ? tenant.trialStartedAt || tenant.joinedAt
    : tenant.subscriptionStartedAt || tenant.joinedAt || tenant.createdAt
  const end = trial.isTrial ? trial.trialEndsAt : tenant.renewalDate
  if (!end) return { start, end: null, percent: 0, tone: 'ok', text: 'No end date' }

  const today = dayjs().startOf('day')
  const daysLeft = dayjs(end).startOf('day').diff(today, 'day')
  const totalDays =
    dayjs(end).startOf('day').diff(dayjs(start || end).startOf('day'), 'day') || TRIAL_DURATION_DAYS
  const isOver = trial.isExpired || daysLeft < 0

  let text = `${plural(daysLeft, 'day')} left`
  if (daysLeft < 0) text = `Ended ${plural(-daysLeft, 'day')} ago`
  else if (isOver) text = 'Ended today'
  else if (daysLeft === 0) text = 'Ends today'

  return {
    start,
    end,
    percent: isOver ? 100 : Math.min(100, Math.max(0, Math.round((1 - daysLeft / totalDays) * 100))),
    tone: isOver ? 'over' : daysLeft <= 7 ? 'soon' : 'ok',
    text,
  }
}

/** Health of an account, from the plan limit that is used the most. */
function getHealth(limits) {
  const top = limits.reduce((a, b) => (b.percent > a.percent ? b : a))
  const reason = `${top.label} ${top.used.toLocaleString('en-IN')} / ${top.limit.toLocaleString('en-IN')}`
  if (top.percent >= 100) return { key: 'reached', label: 'Limit Reached', tone: 'rose', reason }
  if (top.percent >= 80) return { key: 'near', label: 'Near Limit', tone: 'amber', reason }
  return { key: 'healthy', label: 'Healthy', tone: 'emerald', reason: '' }
}

export const HEALTH_OPTIONS = [
  { value: 'all', label: 'All Usage' },
  { value: 'healthy', label: 'Healthy' },
  { value: 'near', label: 'Near Limit (80%+)' },
  { value: 'reached', label: 'Limit Reached' },
]

/** Everything the Subscribers & Trials page shows about one business. */
export function getSubscriber(tenant, { plans, users, tickets }) {
  const plan = plans.find((p) => p.id === tenant.planId) || plans[0]
  const trial = getTrialStatus(tenant)
  const roles = users
    .filter((u) => u.companyId === tenant.id && u.status === 'active')
    .map((u) => normalizeRole(u.role, u.tier))

  const makeLimit = (label, used, limitKey, fallback) => {
    const limit = plan?.[limitKey] || tenant[limitKey] || fallback
    return { label, used, limit, percent: getUsagePercent(used, limit) }
  }
  const usage = {
    tickets: makeLimit('Tickets', tickets.filter((tk) => tk.companyId === tenant.id).length, 'maxTicketsPerMonth', 1000),
    messages: makeLimit('Messages', tenant.messagesSent || 0, 'maxMessagesPerMonth', 5000),
    agents: makeLimit('Agents', roles.filter(isAgentRole).length, 'maxAgents', 15),
    departments: makeLimit('Departments', tenant.departmentsUsed || 0, 'maxDepartments', 5),
    queues: makeLimit('Queues', tenant.queuesUsed || 0, 'maxQueues', 5),
  }

  return {
    id: tenant.id,
    tenant,
    plan,
    // A trial borrows a plan's limits, but the business has not bought that plan
    planName: trial.isTrial ? 'Trial' : plan?.name || tenant.plan,
    isTrial: trial.isTrial,
    trial,
    period: getPeriod(tenant, trial),
    usage,
    health: getHealth(Object.values(usage)),
    customers: roles.filter((role) => role === 'CUSTOMER').length,
  }
}
