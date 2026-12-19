import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ROLE_HOME_ROUTES, ROLE_LABELS } from '@/services/permissions'
import { getSafeStorage } from '@/store/persistStorage'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export const useAuthStore = create(
  persist(
    (set) => ({
      currentUser: null,

      login: (email) => {
        const normalized = email?.trim().toLowerCase()
        const users = useUserStore.getState().users
        const match = users.find((u) => u.email.toLowerCase() === normalized)
        if (!match) {
          return { ok: false, error: 'No account found with that email address.' }
        }
        if (match.status !== 'active') {
          return { ok: false, error: 'This account is currently inactive. Contact your administrator.' }
        }
        set({ currentUser: match })
        useToastStore.getState().addToast({
          title: `Welcome back, ${match.name.split(' ')[0]}`,
          message: `Signed in as ${ROLE_LABELS[match.role] || match.role}.`,
          type: 'success',
        })
        return { ok: true, user: match, homeRoute: ROLE_HOME_ROUTES[match.role] || '/login' }
      },

      logout: () => {
        set({ currentUser: null })
        useToastStore.getState().addToast({
          title: 'Signed out',
          message: 'You have been logged out safely.',
          type: 'info',
        })
      },

      switchRole: (role, navigate) => {
        const users = useUserStore.getState().users
        const match = users.find((u) => u.role === role && u.status === 'active')
        if (!match) {
          useToastStore.getState().addToast({
            title: 'Role unavailable',
            message: `No active seed user found for ${role}.`,
            type: 'error',
          })
          return null
        }
        set({ currentUser: match })
        const home = ROLE_HOME_ROUTES[role] || '/login'
        if (typeof navigate === 'function') {
          navigate(home)
        }
        useToastStore.getState().addToast({
          title: `Switched to ${ROLE_LABELS[role] || role}`,
          message: `Viewing workspace as ${match.name}.`,
          type: 'info',
        })
        return match
      },
    }),
    {
      name: 'askeva-auth',
      storage: getSafeStorage('session'),
      partialize: (state) => ({ currentUser: state.currentUser }),
    }
  )
)
