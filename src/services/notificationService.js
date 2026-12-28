import { useNotificationStore } from '@/store/notificationStore'

export function sendNotification({
  companyId,
  roleTarget = [],
  userId = null,
  ticketId = null,
  title,
  message,
}) {
  return useNotificationStore.getState().addNotification({
    companyId,
    roleTarget,
    userId,
    ticketId,
    title,
    message,
  })
}

export function getNotificationsForUser(user) {
  return useNotificationStore.getState().getForUser(user)
}

export function markNotificationRead(id) {
  return useNotificationStore.getState().markAsRead(id)
}

export function markAllNotificationsRead(user) {
  return useNotificationStore.getState().markAllRead(user)
}

export const notificationService = {
  send: sendNotification,
  getForUser: getNotificationsForUser,
  markRead: markNotificationRead,
  markAllRead: markAllNotificationsRead,
}
