import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight } from 'lucide-react'
import { DEMO_PERSONAS, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { switchRole } from '@/redux/slices/authSlice'
import { cn } from '@/utils/helpers/cn'
import { Select } from '@/components/elements'

export function RoleSwitcher({ compact = false, theme = 'light', className = '' }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const currentUser = useSelector((s) => s.auth.currentUser)

  if (!currentUser) return null

  const isSidebar = theme === 'sidebar'
  const canonicalRole = normalizeRole(currentUser.role, currentUser.tier) || currentUser.role

  return (
    <div className={cn('full-width', className)}>
      {!compact && (
        <div
          className={cn(
            'row text-11px gap-1-5 medium caps role-switcher-demo-role-switch-row',
            isSidebar ? 'text-success-200-80' : 'text-faint'
          )}
        >
          <ArrowLeftRight className="icon-xs" />
          <span>Demo Role Switch</span>
        </div>
      )}
      <Select
        bare
        variant="borderless"
        aria-label="Switch demo role"
        value={canonicalRole}
        onChange={(e) => {
          const val = e.target.value
          dispatch(switchRole(val, navigate))
        }}
        className={cn(
          'text-small medium full-width clickable focus-no-outline role-switcher-switch-demo-role-select',
          isSidebar
            ? 'hover-bg-white-15 on-primary bg-white-10 role-switcher-switch-demo-role-select-sidebar'
            : 'border-border bg-surface-body role-switcher-switch-demo-role-select-not-sidebar',
          compact ? 'pl-2-pr-2 role-switcher-switch-demo-role-select-compact' : 'role-switcher-switch-demo-role-select-not-compact'
        )}
      >
        {DEMO_PERSONAS.map((persona) => (
          <option key={persona.key} value={persona.key}>
            {persona.label}
          </option>
        ))}
      </Select>
    </div>
  )
}
