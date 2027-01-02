import dayjs from 'dayjs'
import {
  DEFAULT_LEAD_SOURCES,
  FREE_TRIAL_OPTION,
  LEAD_CHANNELS,
  LEAD_PRIORITIES,
  LEAD_STATUSES,
} from '@/data/leads'
import { formatINR } from '@/utils/helpers/formatters'

export function getLeadStatuses() {
  return LEAD_STATUSES
}

export function getDefaultLeadSources() {
  return DEFAULT_LEAD_SOURCES
}

export function getLeadPriorities() {
  return LEAD_PRIORITIES
}

export function getLeadChannels() {
  return LEAD_CHANNELS
}

/** What a lead can start on when converted: the free trial, or a paid plan. */
export function getStartingPlanOptions(plans) {
  return [
    FREE_TRIAL_OPTION,
    ...plans.filter((p) => p.status !== 'inactive').map((p) => ({ value: p.id, label: `${p.name} (${formatINR(p.monthlyPrice)}/mo)` })),
  ]
}

/** There is no sales role yet, so leads are assigned to active ASKEVA staff. */
export function getSalespeople(users) {
  return users.filter((u) => ['platform', 'internal'].includes(u.companyId) && u.status === 'active')
}

/** The options plus values already saved on older leads that are no longer in the list. */
export function withCurrent(options, ...saved) {
  return [...new Set([...options, ...saved.filter(Boolean)])]
}

/** Does the lead's follow-up fall in `range`: overdue, today, week (next 7 days) or none (no date)? */
export function matchesFollowUp(lead, range) {
  const date = lead.followUpDate
  if (range === 'none') return !date
  if (!date) return false
  const today = dayjs().format('YYYY-MM-DD')
  if (range === 'today') return date === today
  if (range === 'week') return date >= today && date <= dayjs().add(7, 'day').format('YYYY-MM-DD')
  // Finished leads need no follow-up, so they are never overdue
  return date < today && !['Converted', 'Lost'].includes(lead.status)
}

export function getEmptyLead() {
  return {
    businessName: '',
    industry: '',
    website: '',
    contactPerson: '',
    designation: '',
    email: '',
    phone: '',
    leadSource: '',
    status: 'New',
    priority: 'Medium',
    assignedToId: '',
    followUpDate: '',
    expectedUsers: '',
    requiredChannels: [],
    remarks: '',
  }
}
