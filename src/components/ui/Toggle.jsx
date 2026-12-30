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
        'inline-flex items-center gap-3 select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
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
          'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
          checked ? 'bg-brand-600' : 'bg-slate-200'
        )}
      >
        <motion.span
          layout={!shouldReduceMotion}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className={cn(
            'pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm',
            checked ? 'translate-x-5' : 'translate-x-0'
          )}
        />
      </button>
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-medium text-slate-900">{label}</span>}
          {description && <span className="text-xs text-slate-500">{description}</span>}
        </span>
      )}
    </label>
  )
}
