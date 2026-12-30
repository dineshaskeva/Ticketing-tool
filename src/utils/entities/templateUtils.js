import {
  TICKETING_PLACEHOLDERS,
  TICKETING_PREVIEW_SAMPLE,
  TICKETING_TEMPLATE_CATEGORIES,
} from '@/data/templates'

export function getTicketingTemplateCategories() {
  return TICKETING_TEMPLATE_CATEGORIES
}

export function getTicketingPlaceholders() {
  return TICKETING_PLACEHOLDERS
}

export function interpolateTicketingTemplate(text = '') {
  let out = String(text)
  Object.entries(TICKETING_PREVIEW_SAMPLE).forEach(([token, value]) => {
    out = out.split(token).join(value)
  })
  return out
}
