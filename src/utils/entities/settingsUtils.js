import {
  SEED_BUSINESS_HOURS,
  SEED_CANNED_REPLIES,
  SEED_HOLIDAYS,
  SEED_KB_ARTICLES,
  SEED_MACROS,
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
