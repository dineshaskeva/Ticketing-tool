import { Form as AntForm } from 'antd'
import { cn } from '@/utils/helpers/cn'

/** Label, error and hint around one input. Used by Input, Textarea and the selects. */
export function Field({ id, label, required, error, hint, className = '', children }) {
  return (
    <AntForm.Item
      layout="vertical"
      colon={false}
      htmlFor={id}
      label={
        label && (
          <span className="medium">
            {label}
            {required && <span className="required-mark required-mark-spaced">*</span>}
          </span>
        )
      }
      validateStatus={error ? 'error' : undefined}
      help={error || hint || undefined}
      className={cn('full-width', className)}
    >
      {children}
    </AntForm.Item>
  )
}

/**
 * Ant Design selects and pickers are not real form inputs, so the browser cannot
 * check `required` on them. This invisible input makes that check work.
 * Disabled fields are skipped, as in any form.
 */
export function RequiredCheck({ value, disabled = false }) {
  return (
    <input
      className="required-check"
      tabIndex={-1}
      aria-hidden="true"
      required
      disabled={disabled}
      value={value ?? ''}
      onChange={() => {}}
    />
  )
}
