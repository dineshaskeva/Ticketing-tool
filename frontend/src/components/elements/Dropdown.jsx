import { Dropdown as AntDropdown } from 'antd'
import { cn } from '@/utils/helpers/cn'

function toMenuItem(item, idx) {
  if (item.divider) return { type: 'divider', key: `divider-${idx}` }
  const key = String(item.key || item.label || idx)
  if (item.badge) {
    return {
      key,
      type: 'group',
      label: (
        <div className="stack-tight">
          <div className="text-body ellipsis semibold-ink">{item.label}</div>
          <div>{item.badge}</div>
        </div>
      ),
    }
  }
  return {
    key,
    label: item.label,
    icon: item.icon,
    danger: item.danger,
    disabled: item.disabled,
    onClick: ({ domEvent }) => {
      domEvent.stopPropagation()
      item.onClick?.()
    },
  }
}

export function Dropdown({ trigger, items = [], align = 'right', className = '' }) {
  return (
    // Clicks stay in here, so opening a row's menu does not also open the row
    <div className={cn('inline-block', className)} onClick={(e) => e.stopPropagation()}>
      <AntDropdown
        trigger={['click']}
        placement={align === 'left' ? 'bottomLeft' : 'bottomRight'}
        menu={{ items: items.map(toMenuItem) }}
        classNames={{ root: 'dropdown-menu' }}
      >
        <div>{trigger}</div>
      </AntDropdown>
    </div>
  )
}
