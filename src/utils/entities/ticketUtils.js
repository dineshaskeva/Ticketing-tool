import {
  SEED_ACTIVITY_LOG,
  SEED_APPROVALS,
  SEED_MESSAGES,
  SEED_TICKETS,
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
