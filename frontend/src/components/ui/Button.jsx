import { motion, useReducedMotion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

const VARIANT_CLASSES = {
  primary:
    'button-variant-primary',
  secondary:
    'button-variant-secondary',
  ghost:
    'button-variant-ghost',
  danger:
    'button-variant-danger',
}

const SIZE_CLASSES = {
  sm: 'button-size-sm',
  md: 'button-size-md',
  lg: 'button-size-lg',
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
        'button',
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary,
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="button-loader2-icon" />
      ) : leftIcon ? (
        <span className="button-left-icon-label">{leftIcon}</span>
      ) : null}
      {children && <span>{children}</span>}
      {!loading && rightIcon ? (
        <span className="button-left-icon-label">{rightIcon}</span>
      ) : null}
    </motion.button>
  )
}
