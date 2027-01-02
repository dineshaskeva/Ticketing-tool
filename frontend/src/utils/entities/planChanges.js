import {
  describeAnnualRule,
  getPlanIntegrations,
  getPlanSavePercent,
  PLAN_LIMIT_FIELDS,
  PLAN_PRICE_FIELDS,
} from '@/utils/entities/planUtils'
import { formatINR } from '@/utils/helpers/formatters'

const formatCount = (value) => value.toLocaleString('en-IN')
const formatPercent = (value) => `${value}%`
const toNumber = (value) => Number(value) || 0
const getStatus = (plan) => (plan.status === 'inactive' ? 'Inactive' : 'Active')
const missingFrom = (list = [], other = []) => list.filter((item) => !other.includes(item))
const getIntegrationName = (id) => getPlanIntegrations().find((i) => i.id === id)?.name || id

/**
 * What an edit changed in a plan: [{ group, label, before, after, difference, direction }].
 * `direction`: up, down or none. Anything that stayed the same is left out.
 */
export function getPlanChanges(before, after) {
  const changes = []
  const addText = (label, from, to) => {
    if ((from || '') !== (to || '')) {
      changes.push({ group: 'Details', label, before: from || '—', after: to || '—', difference: '', direction: 'none' })
    }
  }
  const addNumber = (group, label, from, to, format) => {
    if (from === to) return
    const gap = to - from
    const sign = gap > 0 ? '+' : '−'
    // A change of a percentage is given in points, not as a percentage of a percentage
    const share = from > 0 && format !== formatPercent ? ` (${sign}${Math.round((Math.abs(gap) / from) * 1000) / 10}%)` : ''
    changes.push({
      group,
      label,
      before: format(from),
      after: format(to),
      difference: `${sign}${format(Math.abs(gap))}${share}`,
      direction: gap > 0 ? 'up' : 'down',
    })
  }
  const addList = (label, from, to, getName = (item) => item) => {
    const added = missingFrom(to, from).map(getName)
    const removed = missingFrom(from, to).map(getName)
    const shared = { group: 'Features', label }
    if (added.length) {
      changes.push({ ...shared, before: 'Not included', after: added.join(', '), difference: `${added.length} added`, direction: 'up' })
    }
    if (removed.length) {
      changes.push({ ...shared, before: removed.join(', '), after: 'Not included', difference: `${removed.length} removed`, direction: 'down' })
    }
  }

  PLAN_PRICE_FIELDS.forEach(({ key, label }) =>
    addNumber('Pricing', label.replace(' (INR)', ''), toNumber(before[key]), toNumber(after[key]), formatINR)
  )
  addNumber('Pricing', 'Annual Save', getPlanSavePercent(before), getPlanSavePercent(after), formatPercent)
  PLAN_LIMIT_FIELDS.forEach(({ key, label }) =>
    addNumber('Limits', label, toNumber(before[key]), toNumber(after[key]), formatCount)
  )
  addList('Modules', before.enabledModules, after.enabledModules)
  addList('Integrations', before.enabledIntegrations, after.enabledIntegrations, getIntegrationName)
  addText('Annual Billing Rule', describeAnnualRule(before), describeAnnualRule(after))
  addText('Plan Name', before.name, after.name)
  addText('Tagline', before.tagline, after.tagline)
  addText('Status', getStatus(before), getStatus(after))
  return changes
}
