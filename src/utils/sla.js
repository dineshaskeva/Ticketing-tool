export const SLA_HOURS = {
  high: 4,
  medium: 24,
  low: 48,
}

export const SLA_LABEL = {
  high: 'Within 4 hours',
  medium: 'Within 24 hours',
  low: 'Within 48 hours',
}

/**
 * Calculate an ISO SLA deadline from a start timestamp and priority.
 * @param {'high'|'medium'|'low'} priority
 * @param {string|Date} [fromDate]
 * @returns {string}
 */
export function computeSlaDeadline(priority, fromDate = new Date()) {
  const hours = SLA_HOURS[priority] ?? SLA_HOURS.medium
  const start = new Date(fromDate)
  return new Date(start.getTime() + hours * 3600 * 1000).toISOString()
}

/**
 * Evaluate SLA progress and risk state for a ticket.
 * @param {{ priority: string, createdAt: string, slaDeadline: string, status: string }} ticket
 * @returns {{ percentRemaining: number, remainingMs: number, label: string, riskLevel: 'met'|'healthy'|'warning'|'critical'|'breached' }}
 */
export function getSlaStatus(ticket) {
  if (!ticket) {
    return { percentRemaining: 100, remainingMs: 0, label: '—', riskLevel: 'healthy' }
  }

  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    return { percentRemaining: 100, remainingMs: 0, label: 'SLA Met', riskLevel: 'met' }
  }

  const totalHours = SLA_HOURS[ticket.priority] ?? SLA_HOURS.medium
  const totalMs = totalHours * 3600 * 1000
  const deadlineMs = new Date(ticket.slaDeadline).getTime()
  const nowMs = Date.now()
  const remainingMs = deadlineMs - nowMs

  if (remainingMs <= 0) {
    const overdueMin = Math.abs(Math.floor(remainingMs / 60000))
    const label =
      overdueMin < 60
        ? `Breached ${overdueMin}m`
        : `Breached ${Math.floor(overdueMin / 60)}h`
    return { percentRemaining: 0, remainingMs, label, riskLevel: 'breached' }
  }

  const percentRemaining = Math.min(100, Math.max(1, Math.round((remainingMs / totalMs) * 100)))
  const remMinutes = Math.floor(remainingMs / 60000)
  const label =
    remMinutes < 60
      ? `${remMinutes}m left`
      : remMinutes < 24 * 60
      ? `${Math.floor(remMinutes / 60)}h ${remMinutes % 60}m left`
      : `${Math.floor(remMinutes / (24 * 60))}d ${Math.floor((remMinutes % (24 * 60)) / 60)}h left`

  let riskLevel = 'healthy'
  if (percentRemaining < 20) riskLevel = 'critical'
  else if (percentRemaining <= 50) riskLevel = 'warning'

  return { percentRemaining, remainingMs, label, riskLevel }
}
