import { forwardRef } from 'react'
import { Button as AntButton } from 'antd'
import { cn } from '@/utils/helpers/cn'

const VARIANTS = {
  primary: { type: 'primary' },
  secondary: { type: 'default' },
  ghost: { type: 'text' },
  danger: { type: 'primary', danger: true },
  'danger-outline': { type: 'default', danger: true },
  // No look of its own: the className decides (icon buttons, cards, menu rows)
  plain: { type: 'text' },
}

const SIZES = { sm: 'small', md: 'middle', lg: 'large' }

export const Button = forwardRef(function Button(
  {
    children,
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    leftIcon = null,
    rightIcon = null,
    className = '',
    type = 'button',
    ...props
  },
  ref
) {
  const isPlain = variant === 'plain'

  return (
    <AntButton
      ref={ref}
      {...(VARIANTS[variant] || VARIANTS.primary)}
      htmlType={type}
      size={SIZES[size] || SIZES.md}
      loading={loading}
      disabled={disabled}
      icon={leftIcon}
      className={cn(isPlain && 'btn-plain', className)}
      {...props}
    >
      {isPlain || children === undefined || children === null ? children : <span>{children}</span>}
      {!loading && rightIcon}
    </AntButton>
  )
})
