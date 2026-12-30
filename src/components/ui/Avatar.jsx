import { cn } from '@/utils/helpers/cn'

const PALETTE = [
  'bg-brand-100 text-brand-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-purple-100 text-purple-700',
  'bg-rose-100 text-rose-700',
]

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getToneIndex(name = '') {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash)
  }
  return Math.abs(hash) % PALETTE.length
}

const SIZE_MAP = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
}

export function Avatar({ name = '', size = 'md', online = false, className = '' }) {
  const tone = PALETTE[getToneIndex(name)]
  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-full font-semibold shrink-0 select-none',
        tone,
        SIZE_MAP[size] || SIZE_MAP.md,
        className
      )}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
      {online && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
      )}
    </div>
  )
}

export function AvatarGroup({ users = [], max = 4, size = 'sm', className = '' }) {
  const visible = users.slice(0, max)
  const overflow = users.length - visible.length

  return (
    <div className={cn('flex items-center -space-x-2', className)}>
      {visible.map((u, idx) => (
        <Avatar
          key={u.id || u.name || idx}
          name={u.name}
          size={size}
          className="ring-2 ring-white"
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-600 font-medium ring-2 ring-white',
            SIZE_MAP[size] || SIZE_MAP.sm
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  )
}
