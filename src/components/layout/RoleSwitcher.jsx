import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight } from 'lucide-react'
import { ROLE_LABELS, ROLES } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/utils/cn'

export function RoleSwitcher({ compact = false, theme = 'light', className = '' }) {
  const navigate = useNavigate()
  const currentUser = useAuthStore((s) => s.currentUser)
  const switchRole = useAuthStore((s) => s.switchRole)

  if (!currentUser) return null

  const isSidebar = theme === 'sidebar'

  return (
    <div className={cn('w-full', className)}>
      {!compact && (
        <div
          className={cn(
            'flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider mb-1.5 px-1',
            isSidebar ? 'text-emerald-200/80' : 'text-slate-400'
          )}
        >
          <ArrowLeftRight className="w-3 h-3" />
          <span>Demo Role Switch</span>
        </div>
      )}
      <select
        aria-label="Switch demo role"
        value={currentUser.role}
        onChange={(e) => switchRole(e.target.value, navigate)}
        className={cn(
          'w-full rounded-lg border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer transition-colors',
          isSidebar
            ? 'border-white/20 bg-white/10 text-white hover:bg-white/15 [&>option]:text-slate-900'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
          compact ? 'h-8 px-2' : 'h-9 px-2.5'
        )}
      >
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {ROLE_LABELS[role]}
          </option>
        ))}
      </select>
    </div>
  )
}
