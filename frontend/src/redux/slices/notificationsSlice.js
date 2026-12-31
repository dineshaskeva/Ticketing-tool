import { createSlice } from '@reduxjs/toolkit'
import { getSeedNotifications } from '@/utils/entities/notificationUtils'
import { normalizeRole } from '@/utils/domain/permissions'
import { nextUid, STORAGE_KEYS } from '@/utils/storage/storageService'

let notifSeq = 100

const markRead = (state, ids) => {
  const idSet = new Set(ids)
  state.notifications.forEach((n) => {
    if (idSet.has(n.id)) n.read = true
  })
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: { notifications: getSeedNotifications() },
  reducers: {
    notificationsPatched: (state, action) => {
      Object.assign(state, action.payload)
    },
    addNotification: {
      prepare: ({ companyId, roleTarget = [], userId = null, ticketId = null, category = null, title, message }) => ({
        payload: {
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
      }),
      reducer: (state, action) => {
        state.notifications.unshift(action.payload)
      },
    },
    markAsRead: (state, action) => markRead(state, [action.payload]),
    bulkMarkAsRead: (state, action) => markRead(state, action.payload || []),
    snoozeNotification: {
      prepare: (id, hours = 2) => ({
        payload: { id, snoozedUntil: new Date(Date.now() + hours * 3600000).toISOString() },
      }),
      reducer: (state, action) => {
        const target = state.notifications.find((n) => n.id === action.payload.id)
        if (target) target.snoozedUntil = action.payload.snoozedUntil
      },
    },
    archiveNotification: {
      prepare: (id, archived = true) => ({ payload: { id, archived } }),
      reducer: (state, action) => {
        const target = state.notifications.find((n) => n.id === action.payload.id)
        if (target) target.archived = action.payload.archived
      },
    },
    deleteNotification: (state, action) => {
      state.notifications = state.notifications.filter((n) => n.id !== action.payload)
    },
    bulkDeleteNotifications: (state, action) => {
      const idSet = new Set(action.payload || [])
      state.notifications = state.notifications.filter((n) => !idSet.has(n.id))
    },
  },
})

export const {
  notificationsPatched,
  addNotification,
  markAsRead,
  bulkMarkAsRead,
  snoozeNotification,
  archiveNotification,
  deleteNotification,
  bulkDeleteNotifications,
} = notificationsSlice.actions

/** Notifications a user may see, based on their role and company. */
export const selectNotificationsForUser = (state, user) => {
  if (!user) return []
  const userRole = normalizeRole(user.role, user.tier) || user.role
  return state.notifications.notifications.filter((n) => {
    const targets = (n.roleTarget || []).map((r) => normalizeRole(r) || r)
    if (userRole === 'SUPER_ADMIN') {
      return n.companyId === 'platform' || targets.includes('SUPER_ADMIN')
    }
    if (n.companyId !== user.companyId) return false
    if (n.userId) return n.userId === user.id
    return targets.includes(userRole)
  })
}

export const markAllRead = (user) => (dispatch, getState) => {
  if (!user) return
  dispatch(bulkMarkAsRead(selectNotificationsForUser(getState(), user).map((n) => n.id)))
}

export const notificationsPersist = {
  key: 'notifications',
  storageKey: STORAGE_KEYS.NOTIFICATIONS,
  version: 3,
  crossTab: true,
  hydrate: notificationsPatched,
  migrate: (persisted, version) => {
    if (version < 3 || !Array.isArray(persisted?.notifications)) {
      return { notifications: getSeedNotifications() }
    }
    return persisted
  },
}

export default notificationsSlice.reducer
