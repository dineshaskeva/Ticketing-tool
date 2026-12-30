import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getSeedCompanyPermissions } from '@/utils/entities/permissionUtils'
import { getSafeStorage, registerCrossTabSync, STORAGE_KEYS } from '@/utils/storage/persistStorage'

export const usePermissionStore = create(
  persist(
    (set) => ({
      companyPermissions: getSeedCompanyPermissions(),

      toggleCompanyPermission: (companyId, permissionKey) =>
        set((state) => {
          const currentCompany = state.companyPermissions[companyId] || {}
          const currentVal = currentCompany[permissionKey] !== false
          return {
            companyPermissions: {
              ...state.companyPermissions,
              [companyId]: {
                ...currentCompany,
                [permissionKey]: !currentVal,
              },
            },
          }
        }),

      initCompanyPermissions: (companyId) =>
        set((state) => {
          if (state.companyPermissions[companyId]) return state
          return {
            companyPermissions: {
              ...state.companyPermissions,
              [companyId]: {
                'user.createManager': true,
                'reports.view': true,
                'user.manageCustomers': true,
              },
            },
          }
        }),
    }),
    {
      name: STORAGE_KEYS.PERMISSIONS,
      version: 3,
      migrate: (persisted, version) => {
        if (version < 3 || !persisted?.companyPermissions) {
          return { companyPermissions: getSeedCompanyPermissions() }
        }
        return persisted
      },
      storage: getSafeStorage('local'),
      partialize: (state) => ({ companyPermissions: state.companyPermissions }),
    }
  )
)

registerCrossTabSync(STORAGE_KEYS.PERMISSIONS, usePermissionStore)
