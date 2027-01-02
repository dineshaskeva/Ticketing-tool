import dayjs from 'dayjs'
import {
  CANNED_REPLY_CATEGORIES,
  CLASSIFICATION_OPTIONS,
  COUNTRY_CODES,
  MY_TICKETS_FILTER_TABS,
  PRIORITY_DROPDOWN_OPTIONS,
  SEED_ACTIVITY_LOG,
  SEED_APPROVALS,
  SEED_MESSAGES,
  SEED_TICKETS,
  WEEKDAYS,
} from '@/data/tickets'

export function getSeedTickets() {
  return SEED_TICKETS
}

export function findSeedTicketById(ticketId) {
  return SEED_TICKETS.find((t) => t.id === ticketId) || null
}

export function getSeedTicketsByCompany(companyId) {
  return SEED_TICKETS.filter((t) => t.companyId === companyId)
}

export function getSeedMessages(ticketId) {
  if (!ticketId) return SEED_MESSAGES
  return SEED_MESSAGES.filter((m) => m.ticketId === ticketId)
}

export function getSeedActivityLog(ticketId) {
  if (!ticketId) return SEED_ACTIVITY_LOG
  return SEED_ACTIVITY_LOG.filter((a) => a.ticketId === ticketId)
}

export function getSeedApprovals() {
  return SEED_APPROVALS
}

export function getWeekdays() {
  return WEEKDAYS
}

export function getCannedReplyCategories() {
  return CANNED_REPLY_CATEGORIES
}

export function getMyTicketsFilterTabs() {
  return MY_TICKETS_FILTER_TABS
}

export function getPriorityDropdownOptions() {
  return PRIORITY_DROPDOWN_OPTIONS
}

export function getClassificationOptions() {
  return CLASSIFICATION_OPTIONS
}

export function getCountryCodes() {
  return COUNTRY_CODES
}

/** Tickets a business created this calendar month. The plan's ticket limit is checked against this. */
export function countTicketsThisMonth(tickets, companyId) {
  return tickets.filter((t) => t.companyId === companyId && dayjs(t.createdAt).isSame(dayjs(), 'month')).length
}
