import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight } from 'lucide-react'
import { DEMO_PERSONAS, normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/utils/helpers/cn'

export function RoleSwitcher({ compact = false, theme = 'light', className = '' }) {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const switchRole = useAuthStore((s) => s.switchRole)

  if (!currentUser) return null

  const isSidebar = theme === 'sidebar'
  const canonicalRole = normalizeRole(currentUser.role, currentUser.tier) || currentUser.role

  return (
    <div className={cn('full-width', className)}>
      {!compact && (
        <div
          className={cn(
            'role-switcher-demo-role-switch-row',
            isSidebar ? 'role-switcher-demo-role-switch-row-sidebar' : 'text-faint'
          )}
        >
          <ArrowLeftRight className="icon-xs" />
          <span>Demo Role Switch</span>
        </div>
      )}
      <select
        aria-label="Switch demo role"
        value={canonicalRole}
        onChange={(e) => {
          const val = e.target.value
          switchRole(val, navigate)
        }}
        className={cn(
          'role-switcher-switch-demo-role-select',
          isSidebar
            ? 'role-switcher-switch-demo-role-select-sidebar'
            : 'role-switcher-switch-demo-role-select-not-sidebar',
          compact ? 'role-switcher-switch-demo-role-select-compact' : 'role-switcher-switch-demo-role-select-not-compact'
        )}
      >
        {DEMO_PERSONAS.map((persona) => (
          <option key={persona.key} value={persona.key}>
            {persona.label}
          </option>
        ))}
      </select>
    </div>
  )
}
