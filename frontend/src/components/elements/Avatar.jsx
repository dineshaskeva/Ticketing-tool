import { cn } from '@/utils/helpers/cn'

const PALETTE = [
  'tone-primary',
  'avatar-palette',
  'avatar-palette-2',
  'avatar-palette-3',
  'avatar-palette-4',
  'avatar-palette-5',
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
  xs: 'avatar-size-xs',
  sm: 'avatar-size-sm',
  md: 'avatar-size-md',
  lg: 'avatar-size-lg',
}

export function Avatar({ name = '', size = 'md', online = false, className = '' }) {
  const tone = PALETTE[getToneIndex(name)]
  return (
    <div
      className={cn(
        'avatar-row',
        tone,
        SIZE_MAP[size] || SIZE_MAP.md,
        className
      )}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
      {online && (
        <span className="rounded-full size-2-5 absolute avatar-label" />
      )}
    </div>
  )
}

export function AvatarGroup({ users = [], max = 4, size = 'sm', className = '' }) {
  const visible = users.slice(0, max)
  const overflow = users.length - visible.length

  return (
    <div className={cn('avatar-row-2', className)}>
      {visible.map((u, idx) => (
        <Avatar
          key={u.id || u.name || idx}
          name={u.name}
          size={size}
          className="avatar"
        />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'avatar-overflow-label',
            SIZE_MAP[size] || SIZE_MAP.sm
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  )
}
