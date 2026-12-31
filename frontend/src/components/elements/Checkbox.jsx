import { Check } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export function Checkbox({ checked = false, onChange, label, disabled = false, className = '' }) {
  return (
    <label
      className={cn(
        'checkbox-field-label',
        disabled ? 'checkbox-field-label-disabled' : 'clickable',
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
          'row icon-md smooth justify-center rounded-1 checkbox-button',
          checked
            ? 'fill-primary-outlined'
            : 'border-gray-300 bg-surface checkbox-button-not-checked'
        )}
      >
        {checked && <Check className="icon-xs checkbox-check-icon" />}
      </button>
      {label && <span className="text-body text-body-2">{label}</span>}
    </label>
  )
}
