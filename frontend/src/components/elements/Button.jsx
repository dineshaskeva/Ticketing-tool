import { motion, useReducedMotion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

const VARIANT_CLASSES = {
  primary:
    'btn-primary',
  secondary:
    'btn-secondary',
  ghost:
    'btn-ghost',
  danger:
    'btn-danger',
}

const SIZE_CLASSES = {
  sm: 'btn-sm',
  md: 'btn-md',
  lg: 'btn-lg',
}

export function Button({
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
}) {
  const shouldReduceMotion = useReducedMotion()
  const isDisabled = disabled || loading

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      whileTap={!isDisabled && !shouldReduceMotion ? { scale: 0.97 } : undefined}
      transition={{ duration: 0.12 }}
      className={cn(
        'btn',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="icon-md keep-size button-loader2-icon" />
      ) : leftIcon ? (
        <span className="inline-flex keep-size">{leftIcon}</span>
      ) : null}
      {children && <span>{children}</span>}
      {!loading && rightIcon ? (
        <span className="inline-flex keep-size">{rightIcon}</span>
      ) : null}
    </motion.button>
  )
}
