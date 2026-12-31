import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSeedNotifications } from '@/utils/entities/notificationUtils'
import { normalizeRole } from '@/utils/domain/permissions'
import { getSafeStorage, nextUid, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'

let notifSeq = 100

export const useNotificationStore = create(
  persist(
    (set, get) => ({
      notifications: getSeedNotifications(),

      addNotification: ({ companyId, roleTarget = [], userId = null, ticketId = null, category = null, title, message }) =>
        set((state) => ({
          notifications: [
            {
              id: nextUid('notif', notifSeq++),
              companyId,
              roleTarget: roleTarget.map((r) => normalizeRole(r) || r),
              userId,
              ticketId,
              category,
              title,
              message,
              read: false,
              archived: false,
              snoozedUntil: null,
              createdAt: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        })),

      markAsRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      snoozeNotification: (id, hours = 2) =>
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id
              ? { ...n, snoozedUntil: new Date(Date.now() + hours * 3600000).toISOString() }
              : n
          ),
        })),

      archiveNotification: (id, archived = true) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, archived } : n)),
        })),

      bulkMarkAsRead: (ids = []) => {
        const idSet = new Set(ids)
        set((state) => ({
          notifications: state.notifications.map((n) =>
            idSet.has(n.id) ? { ...n, read: true } : n
          ),
        }))
      },

      bulkDeleteNotifications: (ids = []) => {
        const idSet = new Set(ids)
        set((state) => ({
          notifications: state.notifications.filter((n) => !idSet.has(n.id)),
        }))
      },

      markAllRead: (user) => {
        if (!user) return
        const visibleIds = new Set(get().getForUser(user).map((n) => n.id))
        set((state) => ({
          notifications: state.notifications.map((n) =>
            visibleIds.has(n.id) ? { ...n, read: true } : n
          ),
        }))
      },

      deleteNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
        })),

      getForUser: (user) => {
        if (!user) return []
        const userRole = normalizeRole(user.role, user.tier) || user.role
        return get().notifications.filter((n) => {
          const targets = (n.roleTarget || []).map((r) => normalizeRole(r) || r)
          if (userRole === 'SUPER_ADMIN') {
            return n.companyId === 'platform' || targets.includes('SUPER_ADMIN')
          }
          if (n.companyId !== user.companyId) return false
          if (n.userId) return n.userId === user.id
          return targets.includes(userRole)
        })
      },
    }),
    {
      name: STORAGE_KEYS.NOTIFICATIONS,
      version: 3,
      storage: getSafeStorage('local'),
      migrate: (persisted, version) => {
        if (version < 3 || !Array.isArray(persisted?.notifications)) {
          return { notifications: getSeedNotifications() }
        }
        return persisted
      },
      partialize: (state) => ({ notifications: state.notifications }),
    }
  )
)

registerCrossTabSync(STORAGE_KEYS.NOTIFICATIONS, useNotificationStore)
