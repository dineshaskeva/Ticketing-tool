import { getSafeZustandStorage, STORAGE_KEYS } from '@/utils/storage/storageService'

export { STORAGE_KEYS }

export function getSafeStorage(kind = 'local') {
  return getSafeZustandStorage(kind)
}

/**
 * Rehydrate a persisted Zustand store whenever another browser tab updates its localStorage key.
 */
export function registerCrossTabSync(storageKey, store) {
  if (typeof window === 'undefined') return
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey && e.newValue) {
      try {
        JSON.parse(e.newValue)
        store.persist?.rehydrate()
      } catch {
        // Ignore corrupted cross-tab payloads
      }
    }
  })
}

/**
 * Generate a collision-free ID suffix across browser reloads.
 */
export function nextUid(prefix, seq) {
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}
