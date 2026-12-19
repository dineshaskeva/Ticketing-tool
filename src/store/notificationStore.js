import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED_NOTIFICATIONS } from '@/data/mockData'
import { getSafeStorage, nextUid, registerCrossTabSync } from '@/store/persistStorage'

let notifSeq = 100
const NOTIF_STORAGE_KEY = 'askeva-notifications'

export const useNotificationStore = create(
  persist(
    (set, get) => ({
      notifications: SEED_NOTIFICATIONS,

      addNotification: ({ companyId, roleTarget = [], userId = null, ticketId = null, title, message }) =>
        set((state) => ({
          notifications: [
            {
              id: nextUid('notif', notifSeq++),
              companyId,
              roleTarget,
              userId,
              ticketId,
              title,
              message,
              read: false,
              createdAt: new Date().toISOString(),
            },
            ...state.notifications,
          ],
        })),

      markAsRead: (id) =>
        set((state) => ({
          notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllRead: (user) => {
        if (!user) return
        const visibleIds = new Set(get().getForUser(user).map((n) => n.id))
        set((state) => ({
          notifications: state.notifications.map((n) =>
            visibleIds.has(n.id) ? { ...n, read: true } : n
          ),
        }))
      },

      getForUser: (user) => {
        if (!user) return []
        return get().notifications.filter((n) => {
          if (user.role === 'superadmin') {
            return n.companyId === 'platform' || n.roleTarget.includes('superadmin')
          }
          if (n.companyId !== user.companyId) return false
          if (n.userId) return n.userId === user.id
          return n.roleTarget.includes(user.role)
        })
      },
    }),
    {
      name: NOTIF_STORAGE_KEY,
      storage: getSafeStorage('local'),
      partialize: (state) => ({ notifications: state.notifications }),
    }
  )
)

registerCrossTabSync(NOTIF_STORAGE_KEY, useNotificationStore)
