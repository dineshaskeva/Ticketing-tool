import { safeRead, safeWrite } from '@/utils/storage/storageService'

/**
 * Persist configuration (one per slice):
 * { key, storageKey, version, storage?: 'local' | 'session', migrate?, partialize?, crossTab? }
 * Saved payload format: { state, version }
 */
function readPersisted({ storageKey, version, storage = 'local', migrate }) {
  const saved = safeRead(storageKey, null, storage)
  if (!saved?.state) return null
  if (typeof saved.version === 'number' && saved.version !== version && migrate) {
    try {
      return migrate(saved.state, saved.version)
    } catch {
      return null
    }
  }
  return saved.state
}

function writePersisted({ storageKey, version, storage = 'local', partialize }, sliceState) {
  safeWrite(storageKey, { state: partialize ? partialize(sliceState) : sliceState, version }, storage)
}

/** Build the preloaded state for every persisted slice, merged over its initial state. */
export function loadPersistedState(configs, initialStates) {
  return Object.fromEntries(
    configs.map((config) => [
      config.key,
      { ...initialStates[config.key], ...(readPersisted(config) || {}) },
    ])
  )
}

/** Save changed slices, and reload a slice when another browser tab updates it. */
export function setupPersistence(store, configs) {
  let previous = store.getState()
  let syncing = false
  configs.forEach((config) => {
    const saved = safeRead(config.storageKey, null, config.storage)
    if (saved?.state && saved.version !== config.version) writePersisted(config, previous[config.key])
  })

  store.subscribe(() => {
    const current = store.getState()
    if (!syncing) {
      configs.forEach((config) => {
        if (current[config.key] !== previous[config.key]) writePersisted(config, current[config.key])
      })
    }
    previous = current
  })

  if (typeof window === 'undefined') return
  window.addEventListener('storage', (event) => {
    const config = configs.find((c) => c.crossTab && c.storageKey === event.key)
    if (!config || !event.newValue) return
    const persisted = readPersisted(config)
    if (!persisted) return
    syncing = true
    try {
      store.dispatch(config.hydrate(persisted))
    } finally {
      syncing = false
    }
  })
}
