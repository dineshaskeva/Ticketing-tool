import { Switch } from 'antd'
import { cn } from '@/utils/helpers/cn'

/** `onChange` gets true or false. */
export function Toggle({ checked = false, onChange, label, description, disabled = false, className = '', ...props }) {
  return (
    <label className={cn('inline-row gap-3', disabled ? 'is-disabled' : 'clickable', className)}>
      <Switch checked={checked} onChange={onChange} disabled={disabled} {...props} />
      {(label || description) && (
        <span className="stack-column">
          {label && <span className="text-body medium text-strong-2">{label}</span>}
          {description && <span className="text-small text-muted">{description}</span>}
        </span>
      )}
    </label>
  )
}
