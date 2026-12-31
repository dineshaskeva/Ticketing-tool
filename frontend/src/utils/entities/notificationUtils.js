import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_CATEGORIES,
  SEED_NOTIFICATIONS,
} from '@/data/notifications'

export function getSeedNotifications() {
  return SEED_NOTIFICATIONS
}

export function getSeedNotificationsByUser(userId) {
  return SEED_NOTIFICATIONS.filter((n) => n.userId === userId)
}

export function getNotificationCategories() {
  return NOTIFICATION_CATEGORIES
}

export function getDefaultNotificationPrefs() {
  return DEFAULT_NOTIFICATION_PREFS
}
