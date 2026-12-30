import { useAuthStore } from '@/store/authStore'
import { ROLE_HOME_ROUTES } from '@/utils/domain/permissions'

/**
 * Deterministic non-plaintext password verifier for frontend-only demo persistence.
 * Never stores or logs plaintext passwords in localStorage or audit logs.
 */
export function hashPassword(plain) {
  if (!plain) return null
  const input = `askeva_salt_v1:${String(plain)}`
  let h1 = 0x811c9dc5
  let h2 = 0x9e3779b9
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i)
    h1 ^= ch
    h1 = Math.imul(h1, 0x01000193)
    h2 ^= ch + i
    h2 = Math.imul(h2, 0x85ebca6b)
  }
  return `v1$${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`
}

export function verifyPassword(plain, storedHash) {
  if (!storedHash) return true
  if (!plain) return false
  return hashPassword(plain) === storedHash
}

export function loginWithCredentials(identifier, password) {
  return useAuthStore.getState().login(identifier, password)
}

export function logoutSession() {
  return useAuthStore.getState().logout()
}

export function getCurrentSessionUser() {
  return useAuthStore.getState().currentUser
}

export function getHomeRouteForUser(user) {
  if (!user) return '/login'
  return ROLE_HOME_ROUTES[user.role] || '/login'
}

export const authService = {
  hashPassword,
  verifyPassword,
  login: loginWithCredentials,
  logout: logoutSession,
  getCurrentUser: getCurrentSessionUser,
  getHomeRoute: getHomeRouteForUser,
}
