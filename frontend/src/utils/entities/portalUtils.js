import {
  ASSISTANT_TRANSLATIONS,
  PORTAL_CATEGORIES,
  QUICK_KB_GUIDES,
  SUPPORT_DESKS,
  SUPPORT_TOPICS,
  TICKET_PROCESS_STEPS,
} from '@/data/portal'

export function getSupportTopics() {
  return SUPPORT_TOPICS
}

export function getPortalCategories() {
  return PORTAL_CATEGORIES
}

export function getTicketProcessSteps() {
  return TICKET_PROCESS_STEPS
}

export function getQuickKbGuides() {
  return QUICK_KB_GUIDES
}

export function getSupportDesks() {
  return SUPPORT_DESKS
}

export function getAssistantTranslations() {
  return ASSISTANT_TRANSLATIONS
}
