import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { can, ROLE_HOME_ROUTES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermissionStore } from '@/store/permissionStore'
import { useToastStore } from '@/store/toastStore'

export function ProtectedRoute({ allow = [], permission = null, children }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyPermissions = usePermissionStore((s) => s.companyPermissions)

  const roleDenied = Boolean(currentUser && allow.length > 0 && !allow.includes(currentUser.role))
  const permDenied = Boolean(
    currentUser &&
      permission &&
      !can(currentUser.role, permission, currentUser.companyId, companyPermissions)
  )

  useEffect(() => {
    if (roleDenied || permDenied) {
      useToastStore.getState().addToast({
        title: 'Access restricted',
        message: 'Redirected to your authorized workspace.',
        type: 'error',
      })
    }
  }, [roleDenied, permDenied])

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  if (roleDenied || permDenied) {
    return <Navigate to={ROLE_HOME_ROUTES[currentUser.role] || '/login'} replace />
  }

  return children
}
