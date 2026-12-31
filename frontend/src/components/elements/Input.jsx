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
        <label htmlFor={inputId} className="text-body block medium text-body-2">
          {label}
          {props.required && <span className="required-mark required-mark-spaced">*</span>}
        </label>
      )}
      <div className="row anchor">
        {leftIcon && (
          <span className="row text-faint pointer-events-none absolute-left-3">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'input full-width',
            leftIcon ? 'input-left-icon' : 'input-not-left-icon',
            rightSlot ? 'input-right-slot' : 'input-not-right-slot',
            error ? 'field-invalid' : 'edge-hover',
            className
          )}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        />
        {rightSlot && (
          <div className="row absolute input-right-slot-row">{rightSlot}</div>
        )}
      </div>
      {error && <p className="text-small text-danger-600">{error}</p>}
      {!error && hint && <p className="text-small text-muted">{hint}</p>}
    </div>
  )
})
