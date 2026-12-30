import { createJSONStorage } from 'zustand/middleware'

const memoryFallback = new Map()

export const STORAGE_KEYS = {
  SESSION: 'askeva_ticketing_v1_session',
  USERS: 'askeva_ticketing_v1_users',
  TENANTS: 'askeva_ticketing_v1_tenants',
  TICKETS: 'askeva_ticketing_v1_tickets',
  NOTIFICATIONS: 'askeva_ticketing_v1_notifications',
  SETTINGS: 'askeva_ticketing_v1_settings',
  PERMISSIONS: 'askeva_ticketing_v1_permissions',
  AUDIT: 'askeva_ticketing_v1_audit',
  INTERNAL_SUPPORT: 'askeva_ticketing_v1_internal_support',
  PORTAL_UI: 'askeva-portal-ui-v1',
}

function createFallbackStorage() {
  return {
    getItem: (name) => memoryFallback.get(name) ?? null,
    setItem: (name, value) => memoryFallback.set(name, value),
    removeItem: (name) => memoryFallback.delete(name),
  }
}

function getBackingStorage(kind = 'local') {
  if (typeof window === 'undefined') return createFallbackStorage()
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return createFallbackStorage()
  }
}

/**
 * Safely read and parse JSON from storage; clears corrupted entries instead of crashing.
 */
export function safeRead(key, fallback = null, kind = 'local') {
  const storage = getBackingStorage(kind)
  try {
    const raw = storage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    try {
      storage.removeItem(key)
    } catch {
      // ignore
    }
    return fallback
  }
}

export function safeWrite(key, value, kind = 'local') {
  const storage = getBackingStorage(kind)
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function safeRemove(key, kind = 'local') {
  const storage = getBackingStorage(kind)
  try {
    storage.removeItem(key)
  } catch {
    // ignore
  }
}

/**
 * Zustand-compatible JSON storage with corruption recovery.
 */
export function getSafeZustandStorage(kind = 'local') {
  return createJSONStorage(() => {
    const backing = getBackingStorage(kind)
    return {
      getItem: (name) => {
        try {
          const raw = backing.getItem(name)
          if (!raw) return null
          JSON.parse(raw)
          return raw
        } catch {
          try {
            backing.removeItem(name)
          } catch {
            // ignore
          }
          return null
        }
      },
      setItem: (name, value) => {
        try {
          backing.setItem(name, value)
        } catch {
          // ignore quota errors
        }
      },
      removeItem: (name) => {
        try {
          backing.removeItem(name)
        } catch {
          // ignore
        }
      },
    }
  })
}

export function resetAllDemoStorage() {
  Object.values(STORAGE_KEYS).forEach((key) => {
    safeRemove(key, 'local')
    safeRemove(key, 'session')
  })
}

export const storageService = {
  KEYS: STORAGE_KEYS,
  read: safeRead,
  write: safeWrite,
  remove: safeRemove,
  resetAllDemoStorage,
}
