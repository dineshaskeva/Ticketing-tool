import { useCallback } from 'react'
import { can } from '@/utils/domain/permissions'
import { useSelector } from 'react-redux'

/**
 * Evaluate permissions for the currently authenticated user, reacting live
 * to Superadmin Access Control overrides.
 */
export function usePermission() {
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyPermissions = useSelector((s) => s.permissions.companyPermissions)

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
