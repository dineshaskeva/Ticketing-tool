import {
  ADDRESS_SUGGESTIONS,
  CANCELLATION_STATUS_OPTIONS,
  COLOR_PRESETS,
  DEFAULT_FORM_FIELDS,
  FORM_FIELD_CATEGORIES,
  GST_STATE_CODES,
  JIRA_STATUS_OPTIONS,
  SAMPLE_WEBHOOK_PAYLOAD,
  SEED_BUSINESS_HOURS,
  SEED_CANNED_REPLIES,
  SEED_HOLIDAYS,
  SEED_KB_ARTICLES,
  SEED_MACROS,
  SIDEBAR_STYLES,
  TICKET_SETTINGS_SECTIONS,
} from '@/data/settings'

export function getSeedCannedReplies() {
  return SEED_CANNED_REPLIES
}

export function getSeedKbArticles() {
  return SEED_KB_ARTICLES
}

export function getSeedMacros() {
  return SEED_MACROS
}

export function getSeedBusinessHours() {
  return SEED_BUSINESS_HOURS
}

export function getSeedHolidays() {
  return SEED_HOLIDAYS
}

export function getJiraStatusOptions() {
  return JIRA_STATUS_OPTIONS
}

export function getColorPresets() {
  return COLOR_PRESETS
}

export function getAddressSuggestions() {
  return ADDRESS_SUGGESTIONS
}

export function getGstStateCodes() {
  return GST_STATE_CODES
}

export function getSidebarStyles() {
  return SIDEBAR_STYLES
}

export function getCancellationStatusOptions() {
  return CANCELLATION_STATUS_OPTIONS
}

export function getTicketSettingsSections() {
  return TICKET_SETTINGS_SECTIONS
}

export function getFormFieldCategories() {
  return FORM_FIELD_CATEGORIES
}

export function getDefaultFormFields() {
  return DEFAULT_FORM_FIELDS
}

export function getSampleWebhookPayload() {
  return SAMPLE_WEBHOOK_PAYLOAD
}
