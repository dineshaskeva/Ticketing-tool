import { usePermission } from '@/hooks/usePermission'

export function RequirePermission({ permission, fallback = null, children }) {
  const { can } = usePermission()
  if (!can(permission)) return fallback
  return children
}
