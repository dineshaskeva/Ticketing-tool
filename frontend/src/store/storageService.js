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

  // Saved by single pages. Most add an id at the end, e.g. `${TEMPLATES}-${companyId}`
  TICKET_DRAFT: 'askeva-ticket-draft',
  PROFORMA_SETTINGS: 'askeva-proforma-company-settings',
  PROFORMAS: 'askeva-proformas-v1',
  FOLLOWUP_PRESETS: 'askeva-followup-filter-presets-v1',
  FOLLOWUP_REMINDERS: 'askeva-followup-reminders-v1',
  NOTIFICATION_PREFS: 'askeva-notification-prefs-v1',
  BUSINESS_PROFILE_DRAFT: 'askeva-business-profile-draft',
  BUSINESS_PROFILE_HISTORY: 'askeva-business-profile-history',
  TRIAL_REMINDER: 'askeva-trial-rem',
  SUPPORT_TICKET_META: 'askeva-support-ticket-meta-v1',
  TEMPLATES: 'askeva-ticketing-templates-v1',
  ROLE_MATRIX: 'askeva-role-matrix-v1',
}

/** Light / dark choice. Not demo data, so "Reset demo data" keeps it. */
export const THEME_KEY = 'askeva-theme'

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

/** Read and write plain text (values that are not JSON). */
export function safeReadText(key, kind = 'local') {
  try {
    return getBackingStorage(kind).getItem(key)
  } catch {
    return null
  }
}

export function safeWriteText(key, value, kind = 'local') {
  try {
    getBackingStorage(kind).setItem(key, value)
    return true
  } catch {
    return false
  }
}

/** Generate a collision-free ID suffix across browser reloads. */
export function nextUid(prefix, seq) {
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}

/** Remove everything the app saved, including keys that end with a company or user id. */
export function resetAllDemoStorage() {
  const prefixes = Object.values(STORAGE_KEYS)
  ;['local', 'session'].forEach((kind) => {
    try {
      Object.keys(getBackingStorage(kind))
        .filter((key) => prefixes.some((prefix) => key === prefix || key.startsWith(`${prefix}-`)))
        .forEach((key) => safeRemove(key, kind))
    } catch {
      // ignore
    }
  })
}

export const storageService = {
  KEYS: STORAGE_KEYS,
  read: safeRead,
  write: safeWrite,
  remove: safeRemove,
  resetAllDemoStorage,
}
