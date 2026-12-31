import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { verifyPassword } from '@/services/authService'
import { getRoleLabel, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { getSafeStorage, STORAGE_KEYS } from '@/utils/storage/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export const useAuthStore = create(
  persist(
    (set) => ({
      currentUser: null,

      login: (identifier, password = '') => {
        const normalized = identifier?.trim().toLowerCase()
        const digits = identifier?.replace(/\D/g, '') || ''
        const users = useUserStore.getState().users
        const match = users.find((u) => {
          if (u.email.toLowerCase() === normalized) return true
          if (digits.length >= 10 && u.phone) {
            const userDigits = u.phone.replace(/\D/g, '')
            return userDigits.endsWith(digits.slice(-10))
          }
          return false
        })
        if (!match) {
          return { ok: false, error: 'No account found with that email address or mobile number.' }
        }
        if (match.status !== 'active') {
          return { ok: false, error: 'This account is currently inactive. Contact your administrator.' }
        }
        if (match.passwordHash && !verifyPassword(password, match.passwordHash)) {
          return { ok: false, error: 'Invalid password. Please check your credentials.' }
        }
        const canonicalRole = normalizeRole(match.role, match.tier) || match.role
        const safeUser = { ...match, role: canonicalRole }
        delete safeUser.passwordHash
        set({ currentUser: safeUser })
        useToastStore.getState().addToast({
          title: `Welcome back, ${safeUser.name.split(' ')[0]}`,
          message: `Signed in as ${getRoleLabel(safeUser)}.`,
          type: 'success',
        })
        return {
          ok: true,
          user: safeUser,
          homeRoute: ROLE_HOME_ROUTES[canonicalRole] || '/login',
        }
      },

      logout: () => {
        set({ currentUser: null })
        useToastStore.getState().addToast({
          title: 'Signed out',
          message: 'You have been logged out safely.',
          type: 'info',
        })
      },

      updateCurrentUser: (patch) =>
        set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, ...patch } : null,
        })),

      switchRole: (role, navigate, options = {}) => {
        const canonicalRole = normalizeRole(role, options.tier) || role
        const users = useUserStore.getState().users
        const match =
          (options.companyId
            ? users.find((u) => {
                const uRole = normalizeRole(u.role, u.tier)
                if (uRole !== canonicalRole || u.status !== 'active') return false
                if (u.companyId !== options.companyId) return false
                if (options.tier && u.tier !== options.tier) return false
                return true
              })
            : null) ||
          users.find((u) => {
            const uRole = normalizeRole(u.role, u.tier)
            if (uRole !== canonicalRole || u.status !== 'active') return false
            if (options.tier && u.tier !== options.tier) return false
            return true
          })

        if (!match) {
          useToastStore.getState().addToast({
            title: 'Role unavailable',
            message: `No active user found for ${canonicalRole}.`,
            type: 'error',
          })
          return null
        }

        const sessionUser = { ...match, role: canonicalRole }
        const home = ROLE_HOME_ROUTES[canonicalRole] || '/login'
        if (typeof navigate === 'function') {
          navigate(home, { replace: true })
        }
        set({ currentUser: sessionUser })
        useToastStore.getState().addToast({
          title: `Switched to ${getRoleLabel(sessionUser)}`,
          message: `Viewing workspace as ${sessionUser.name}.`,
          type: 'info',
        })
        return sessionUser
      },
    }),
    {
      name: STORAGE_KEYS.SESSION,
      version: 3,
      migrate: (persisted) => {
        if (!persisted?.currentUser) return { currentUser: null }
        const canonical = normalizeRole(persisted.currentUser.role, persisted.currentUser.tier)
        if (!canonical) return { currentUser: null }
        return {
          ...persisted,
          currentUser: { ...persisted.currentUser, role: canonical },
        }
      },
      storage: getSafeStorage('session'),
      partialize: (state) => ({ currentUser: state.currentUser }),
    }
  )
)
