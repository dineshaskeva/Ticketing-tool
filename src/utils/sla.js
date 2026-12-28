export const SLA_HOURS = {
  critical: 2,
  high: 4,
  medium: 24,
  low: 48,
}

export const SLA_LABEL = {
  critical: 'Within 2 hours',
  high: 'Within 4 hours',
  medium: 'Within 24 hours',
  low: 'Within 48 hours',
}

const DAY_KEYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toMinutes(hhmm = '09:00') {
  const [h, m] = String(hhmm).split(':').map(Number)
  return (Number.isFinite(h) ? h : 9) * 60 + (Number.isFinite(m) ? m : 0)
}

function normalizeBlock(block) {
  if (Array.isArray(block)) {
    return { start: toMinutes(block[0]), end: toMinutes(block[1]) }
  }
  return { start: toMinutes(block?.start), end: toMinutes(block?.end) }
}

function formatYmd(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Calculate an ISO SLA deadline from a start timestamp, honoring business hours & holidays when supplied.
 * @param {'high'|'medium'|'low'} priority
 * @param {string|Date} [fromDate]
 * @param {number|{hours?: number, businessHours?: object, holidays?: Array}|null} [overrideHours]
 * @returns {string}
 */
export function computeSlaDeadline(priority, fromDate = new Date(), overrideHours = null) {
  const opts = typeof overrideHours === 'object' && overrideHours !== null ? overrideHours : {}
  const extracted =
    typeof overrideHours === 'object' && overrideHours !== null
      ? overrideHours.hours
      : overrideHours
  const hours = Number(extracted) || SLA_HOURS[priority] || SLA_HOURS.medium
  const start = new Date(fromDate)

  if (!opts.businessHours?.days) {
    return new Date(start.getTime() + hours * 3600 * 1000).toISOString()
  }

  const holidayDates = new Set((opts.holidays || []).map((h) => h.date))
  const hasAnyShift = Object.values(opts.businessHours.days).some(
    (blocks) => Array.isArray(blocks) && blocks.length > 0
  )
  if (!hasAnyShift) {
    return new Date(start.getTime() + hours * 3600 * 1000).toISOString()
  }

  let remainingMins = Math.max(1, Math.round(hours * 60))
  const cursor = new Date(start.getTime())

  for (let dayGuard = 0; dayGuard < 45 && remainingMins > 0; dayGuard++) {
    const ymd = formatYmd(cursor)
    const dayKey = DAY_KEYS[cursor.getDay()]
    const rawBlocks = holidayDates.has(ymd) ? [] : opts.businessHours.days[dayKey] || []
    const blocks = rawBlocks
      .map(normalizeBlock)
      .filter((b) => b.end > b.start)
      .sort((a, b) => a.start - b.start)

    const curMin = cursor.getHours() * 60 + cursor.getMinutes()
    for (const blk of blocks) {
      if (curMin >= blk.end) continue
      const effStart = Math.max(curMin, blk.start)
      const avail = blk.end - effStart
      if (remainingMins <= avail) {
        cursor.setHours(Math.floor((effStart + remainingMins) / 60), (effStart + remainingMins) % 60, 0, 0)
        remainingMins = 0
        break
      }
      remainingMins -= avail
    }

    if (remainingMins > 0) {
      cursor.setDate(cursor.getDate() + 1)
      cursor.setHours(0, 0, 0, 0)
    }
  }

  return cursor.toISOString()
}

/**
 * Evaluate SLA progress and risk state for a ticket (supports paused SLA on On Hold / Dev).
 */
export function getSlaStatus(ticket) {
  if (!ticket) {
    return { percentRemaining: 100, remainingMs: 0, label: '—', riskLevel: 'healthy', paused: false }
  }

  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    return {
      percentRemaining: 100,
      remainingMs: 0,
      label: ticket.status === 'closed' ? 'Completed' : 'In Review',
      riskLevel: 'met',
      paused: false,
    }
  }

  const totalHours = SLA_HOURS[ticket.priority] ?? SLA_HOURS.medium
  const totalMs = totalHours * 3600 * 1000
  const deadlineMs = new Date(ticket.slaResolutionDue || ticket.slaDeadline).getTime()
  const referenceMs = ticket.pausedAt ? new Date(ticket.pausedAt).getTime() : Date.now()
  const remainingMs = deadlineMs - referenceMs

  if (ticket.pausedAt || ticket.status === 'on_hold') {
    const pct = Math.min(100, Math.max(1, Math.round((Math.max(0, remainingMs) / totalMs) * 100)))
    return {
      percentRemaining: pct,
      remainingMs: Math.max(0, remainingMs),
      label: 'Paused (On Hold)',
      riskLevel: 'warning',
      paused: true,
    }
  }

  if (remainingMs <= 0) {
    const overdueMin = Math.abs(Math.floor(remainingMs / 60000))
    const label =
      overdueMin < 60
        ? `Breached ${overdueMin}m`
        : `Breached ${Math.floor(overdueMin / 60)}h`
    return { percentRemaining: 0, remainingMs, label, riskLevel: 'breached', paused: false }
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

  return { percentRemaining, remainingMs, label, riskLevel, paused: false }
}
