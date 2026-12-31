import { Tooltip as AntTooltip } from 'antd'
import { cn } from '@/utils/helpers/cn'

export function Tooltip({ content, children, position = 'top', className = '' }) {
  if (!content) return children
  return (
    <AntTooltip title={content} placement={position}>
      <span className={cn('inline-flex', className)}>{children}</span>
    </AntTooltip>
  )
}
