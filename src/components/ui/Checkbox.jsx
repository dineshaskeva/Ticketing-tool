import { Check } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Checkbox({ checked = false, onChange, label, disabled = false, className = '' }) {
  return (
    <label
      className={cn(
        'inline-flex items-center gap-2 select-none',
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={checked}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation()
          if (!disabled) onChange?.(!checked)
        }}
        className={cn(
          'w-4 h-4 rounded border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-1',
          checked
            ? 'bg-brand-600 border-brand-600 text-white'
            : 'bg-white border-slate-300 hover:border-brand-500'
        )}
      >
        {checked && <Check className="w-3 h-3 stroke-[3]" />}
      </button>
      {label && <span className="text-sm text-slate-700">{label}</span>}
    </label>
  )
}
