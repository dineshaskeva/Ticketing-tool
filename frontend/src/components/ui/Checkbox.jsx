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
          'checkbox-button',
          checked
            ? 'fill-primary-outlined'
            : 'checkbox-button-not-checked'
        )}
      >
        {checked && <Check className="checkbox-check-icon" />}
      </button>
      {label && <span className="checkbox-label-2">{label}</span>}
    </label>
  )
}
