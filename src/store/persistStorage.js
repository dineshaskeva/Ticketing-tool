import { createJSONStorage } from 'zustand/middleware'

const memoryFallback = new Map()

function createFallbackStorage() {
  return {
    getItem: (name) => memoryFallback.get(name) ?? null,
    setItem: (name, value) => memoryFallback.set(name, value),
    removeItem: (name) => memoryFallback.delete(name),
  }
}

export function getSafeStorage(kind = 'local') {
  return createJSONStorage(() => {
    if (typeof window === 'undefined') return createFallbackStorage()
    return kind === 'session' ? window.sessionStorage : window.localStorage
  })
}

/**
 * Rehydrate a persisted Zustand store whenever another browser tab updates its localStorage key.
 */
export function registerCrossTabSync(storageKey, store) {
  if (typeof window === 'undefined') return
  window.addEventListener('storage', (e) => {
    if (e.key === storageKey && e.newValue) {
      store.persist?.rehydrate()
    }
  })
}

/**
 * Generate a collision-free ID suffix across browser reloads.
 */
export function nextUid(prefix, seq) {
  return `${prefix}-${Date.now().toString(36)}-${seq}`
}
