import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/utils/helpers/cn'

export function Toggle({
  checked = false,
  onChange,
  label,
  description,
  disabled = false,
  className = '',
}) {
  const shouldReduceMotion = useReducedMotion()

  return (
    <label
      className={cn(
        'toggle-field-label',
        disabled ? 'toggle-field-label-disabled' : 'clickable',
        className
      )}
    >
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange?.(!checked)}
        className={cn(
          'inline-row rounded-full keep-size smooth anchor toggle-button',
          checked ? 'bar-primary' : 'bar-neutral'
        )}
      >
        <motion.span
          layout={!shouldReduceMotion}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={cn(
            'toggle-label',
            checked ? 'toggle-label-checked' : 'toggle-label-not-checked'
          )}
        />
      </button>
      {(label || description) && (
        <span className="stack-column">
          {label && <span className="text-body medium text-strong-2">{label}</span>}
          {description && <span className="text-small text-muted">{description}</span>}
        </span>
      )}
    </label>
  )
}
