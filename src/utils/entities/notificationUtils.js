import { SEED_NOTIFICATIONS } from '@/data/notifications'

export function getSeedNotifications() {
  return SEED_NOTIFICATIONS
}

export function getSeedNotificationsByUser(userId) {
  return SEED_NOTIFICATIONS.filter((n) => n.userId === userId)
}
