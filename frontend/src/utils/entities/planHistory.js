import { getTrialStatus } from '@/services/tenantService'
import { formatDate } from '@/utils/helpers/formatters'

/** Kinds of entries in the subscription history. */
export const HISTORY_TYPES = {
  started: { label: 'Started', tone: 'sky' },
  converted: { label: 'Trial to Paid', tone: 'emerald' },
  upgraded: { label: 'Upgraded', tone: 'emerald' },
  downgraded: { label: 'Downgraded', tone: 'amber' },
  trial: { label: 'Moved to Trial', tone: 'sky' },
  billing: { label: 'Billing Changed', tone: 'violet' },
  dates: { label: 'End Date Changed', tone: 'violet' },
  scheduled: { label: 'Scheduled', tone: 'violet' },
  activated: { label: 'Activated', tone: 'emerald' },
  suspended: { label: 'Suspended', tone: 'rose' },
  reactivated: { label: 'Reactivated', tone: 'emerald' },
  edited: { label: 'Plan Edited', tone: 'blue' },
  closed: { label: 'Plan Deactivated', tone: 'slate' },
  reopened: { label: 'Plan Available Again', tone: 'sky' },
}

/** On a trial, or suspended during one without buying a plan since. */
export function isTrialAccount(tenant) {
  if (getTrialStatus(tenant).isTrial) return true
  return tenant.status === 'suspended' && tenant.statusBeforeSuspend === 'trial' && !tenant.subscriptionStartedAt
}

const getPlanLabel = (tenant) => (isTrialAccount(tenant) ? 'Trial' : tenant.plan)
const getCycle = (tenant) => tenant.billingCycle || 'Monthly'

/** One entry. `plan` is the plan before the change; `isPlan` says that from and to are plan names. */
export function createHistoryEntry(tenant, type, details) {
  return {
    tenantId: tenant.id,
    business: tenant.name,
    ownerName: tenant.ownerName,
    type,
    plan: getPlanLabel(tenant),
    from: null,
    to: null,
    note: '',
    ...details,
  }
}

/** Entry for an edit of the plan itself. `changes` comes from getPlanChanges. */
export function createPlanEditEntry(plan, changes, businessCount) {
  return {
    tenantId: null,
    business: `${plan.name} Plan`,
    ownerName: `${businessCount} ${businessCount === 1 ? 'business' : 'businesses'} on this plan`,
    type: 'edited',
    plan: plan.name,
    changes,
  }
}

function getPlanEntry(before, after, plans) {
  const from = getPlanLabel(before)
  const to = getPlanLabel(after)
  const renewal = after.renewalDate ? ` · renews ${formatDate(after.renewalDate)}` : ''
  const note = to === 'Trial' ? '' : `${getCycle(after)}${renewal}`

  if (from === 'Trial' || to === 'Trial') {
    if (from === to) return null
    return createHistoryEntry(before, to === 'Trial' ? 'trial' : 'converted', { from, to, note, isPlan: true })
  }
  if (before.planId !== after.planId) {
    const getPrice = (id) => plans.find((p) => p.id === id)?.monthlyPrice || 0
    const type = getPrice(after.planId) >= getPrice(before.planId) ? 'upgraded' : 'downgraded'
    return createHistoryEntry(before, type, { from, to, note, isPlan: true })
  }
  if (getCycle(before) !== getCycle(after)) {
    return createHistoryEntry(before, 'billing', { from: getCycle(before), to: getCycle(after), note: `${to} plan${renewal}` })
  }
  return null
}

function getTenantEntries(before, after, plans) {
  const entries = []
  const planEntry = getPlanEntry(before, after, plans)
  if (planEntry) entries.push(planEntry)
  else if (before.renewalDate && after.renewalDate && before.renewalDate.slice(0, 10) !== after.renewalDate.slice(0, 10)) {
    entries.push(
      createHistoryEntry(before, 'dates', { from: formatDate(before.renewalDate), to: formatDate(after.renewalDate) })
    )
  }

  const isNewSchedule =
    after.scheduledPlanId &&
    (before.scheduledPlanId !== after.scheduledPlanId || before.scheduledDate !== after.scheduledDate)
  if (isNewSchedule) {
    entries.push(
      createHistoryEntry(before, 'scheduled', {
        from: getPlanLabel(before),
        to: after.scheduledPlanName,
        note: `Starts on ${formatDate(after.scheduledDate)}`,
        isPlan: true,
      })
    )
  }

  if (before.status !== after.status) {
    if (after.status === 'suspended') {
      entries.push(createHistoryEntry(before, 'suspended', { from: 'Active', to: 'Suspended', note: after.suspendReason || '' }))
    } else if (before.status === 'suspended') {
      entries.push(createHistoryEntry(before, 'reactivated', { from: 'Suspended', to: 'Active' }))
    } else if (before.status === 'pending' && !planEntry) {
      entries.push(createHistoryEntry(before, 'activated', { from: 'Pending', to: 'Active' }))
    }
  }
  return entries
}

/** Everything about plans that differs between two lists of businesses. */
export function getHistoryEntries(beforeList, afterList, plans) {
  const beforeById = new Map(beforeList.map((t) => [t.id, t]))
  return afterList.flatMap((after) => {
    const before = beforeById.get(after.id)
    if (before === after) return []
    if (before) return getTenantEntries(before, after, plans)
    return [createHistoryEntry(after, 'started', { to: getPlanLabel(after), isPlan: true })]
  })
}

/** The saved history, plus a first entry for businesses that were here before it was recorded. Newest first. */
export function getFullHistory(history, tenants) {
  const firstEntries = tenants
    .filter((t) => !history.some((h) => h.tenantId === t.id && h.type === 'started'))
    .map((t) => {
      const oldest = history.filter((h) => h.tenantId === t.id).at(-1)
      return {
        ...createHistoryEntry(t, 'started', { to: oldest?.plan || getPlanLabel(t), isPlan: true }),
        id: `start-${t.id}`,
        at: t.joinedAt || t.createdAt,
        isDateOnly: true,
      }
    })
  return [...history, ...firstEntries].sort((a, b) => new Date(b.at) - new Date(a.at))
}
