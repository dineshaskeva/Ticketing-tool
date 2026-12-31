import { createSlice } from '@reduxjs/toolkit'
import { getSeedCompanyPermissions } from '@/utils/entities/permissionUtils'
import { STORAGE_KEYS } from '@/utils/storage/storageService'

const permissionsSlice = createSlice({
  name: 'permissions',
  initialState: { companyPermissions: getSeedCompanyPermissions() },
  reducers: {
    permissionsPatched: (state, action) => {
      Object.assign(state, action.payload)
    },
    toggleCompanyPermission: {
      prepare: (companyId, permissionKey) => ({ payload: { companyId, permissionKey } }),
      reducer: (state, action) => {
        const { companyId, permissionKey } = action.payload
        const current = state.companyPermissions[companyId] || {}
        const enabled = current[permissionKey] !== false
        state.companyPermissions[companyId] = { ...current, [permissionKey]: !enabled }
      },
    },
    initCompanyPermissions: (state, action) => {
      const companyId = action.payload
      if (state.companyPermissions[companyId]) return
      state.companyPermissions[companyId] = {
        'user.createManager': true,
        'reports.view': true,
        'user.manageCustomers': true,
      }
    },
  },
})

export const { permissionsPatched, toggleCompanyPermission, initCompanyPermissions } =
  permissionsSlice.actions

export const permissionsPersist = {
  key: 'permissions',
  storageKey: STORAGE_KEYS.PERMISSIONS,
  version: 3,
  crossTab: true,
  hydrate: permissionsPatched,
  migrate: (persisted, version) => {
    if (version < 3 || !persisted?.companyPermissions) {
      return { companyPermissions: getSeedCompanyPermissions() }
    }
    return persisted
  },
}

export default permissionsSlice.reducer
