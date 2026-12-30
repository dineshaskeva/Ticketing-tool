import { useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { can, normalizeRole, ROLE_HOME_ROUTES } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { usePermissionStore } from '@/store/permissionStore'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'

export function ProtectedRoute({ allow = [], permission = null, feature = null, children }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyPermissions = usePermissionStore((s) => s.companyPermissions)
  // Subscribe to tenants & plans so entitlement changes re-evaluate immediately
  usePlatformStore((s) => s.tenants)
  usePlatformStore((s) => s.plans)

  const canonicalRole = currentUser ? normalizeRole(currentUser.role, currentUser.tier) : null
  const roleDenied = Boolean(currentUser && allow.length > 0 && !allow.includes(canonicalRole))
  const permDenied = Boolean(
    currentUser &&
      permission &&
      !can(canonicalRole, permission, currentUser.companyId, companyPermissions)
  )
  const featureDenied = Boolean(
    currentUser &&
      feature &&
      canonicalRole !== 'SUPER_ADMIN' &&
      !hasFeatureEntitlement(currentUser.companyId, feature)
  )

  useEffect(() => {
    if (roleDenied || permDenied || featureDenied) {
      useToastStore.getState().addToast({
        title: featureDenied ? 'Feature not included in plan' : 'Access restricted',
        message: featureDenied
          ? `"${feature}" is not enabled on your current subscription plan.`
          : 'Redirected to your authorized workspace.',
        type: 'error',
      })
    }
  }, [roleDenied, permDenied, featureDenied, feature])

  if (!currentUser) {
    return <Navigate to="/login" replace />
  }

  if (roleDenied || permDenied || featureDenied) {
    return <Navigate to={ROLE_HOME_ROUTES[canonicalRole] || '/login'} replace />
  }

  return children
}
