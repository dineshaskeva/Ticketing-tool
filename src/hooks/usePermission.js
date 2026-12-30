import { useCallback } from 'react'
import { can } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermissionStore } from '@/store/permissionStore'

/**
 * Evaluate permissions for the currently authenticated user, reacting live
 * to Superadmin Access Control overrides.
 */
export function usePermission() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyPermissions = usePermissionStore((s) => s.companyPermissions)

  const check = useCallback(
    (permission) => {
      if (!currentUser) return false
      return can(currentUser.role, permission, currentUser.companyId, companyPermissions)
    },
    [currentUser, companyPermissions]
  )

  return {
    can: check,
    role: currentUser?.role || null,
    companyId: currentUser?.companyId || null,
  }
}
