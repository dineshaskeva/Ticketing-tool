import { forwardRef, useId } from 'react'
import { cn } from '@/utils/helpers/cn'

export const Input = forwardRef(function Input(
  { label, error, hint, leftIcon, rightSlot, className = '', id, ...props },
  ref
) {
  const autoId = useId()
  const inputId = id || autoId

  return (
    <div className="field-stack-full">
      {label && (
        <label htmlFor={inputId} className="field-label-large-flat">
          {label}
          {props.required && <span className="required-mark-spaced">*</span>}
        </label>
      )}
      <div className="input-row">
        {leftIcon && (
          <span className="input-left-icon-label">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'input',
            leftIcon ? 'input-left-icon' : 'input-not-left-icon',
            rightSlot ? 'input-right-slot' : 'input-not-right-slot',
            error ? 'field-invalid' : 'edge-hover',
            className
          )}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        />
        {rightSlot && (
          <div className="input-right-slot-row">{rightSlot}</div>
        )}
      </div>
      {error && <p className="error-text">{error}</p>}
      {!error && hint && <p className="text-small-muted">{hint}</p>}
    </div>
  )
})
