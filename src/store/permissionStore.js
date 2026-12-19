import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SEED_COMPANY_PERMISSIONS } from '@/data/mockData'
import { getSafeStorage, registerCrossTabSync } from '@/store/persistStorage'

const PERM_STORAGE_KEY = 'askeva-permissions'

export const usePermissionStore = create(
  persist(
    (set) => ({
      companyPermissions: SEED_COMPANY_PERMISSIONS,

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
                'jira.configure': true,
                'user.manageCustomers': true,
              },
            },
          }
        }),
    }),
    {
      name: PERM_STORAGE_KEY,
      storage: getSafeStorage('local'),
      partialize: (state) => ({ companyPermissions: state.companyPermissions }),
    }
  )
)

registerCrossTabSync(PERM_STORAGE_KEY, usePermissionStore)
