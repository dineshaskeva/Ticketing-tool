import { Avatar as AntAvatar, Badge as AntBadge } from 'antd'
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

const SIZES = { xs: 24, sm: 32, md: 36, lg: 44 }
const FONT_SIZES = { xs: 10, sm: 12, md: 12, lg: 14 }

export function Avatar({ name = '', size = 'md', online = false, className = '' }) {
  const avatar = (
    <AntAvatar
      size={SIZES[size] || SIZES.md}
      className={cn('keep-size text-semibold', PALETTE[getToneIndex(name)], className)}
      style={{ fontSize: FONT_SIZES[size] || FONT_SIZES.md }}
      title={name}
      aria-label={name}
    >
      {getInitials(name)}
    </AntAvatar>
  )
  if (!online) return avatar
  return (
    <AntBadge dot status="success" offset={[-4, 28]}>
      {avatar}
    </AntBadge>
  )
}

export function AvatarGroup({ users = [], max = 4, size = 'sm', className = '' }) {
  return (
    <AntAvatar.Group size={SIZES[size] || SIZES.sm} max={{ count: max }} className={className}>
      {users.map((u, idx) => (
        <Avatar key={u.id || u.name || idx} name={u.name} size={size} />
      ))}
    </AntAvatar.Group>
  )
}
