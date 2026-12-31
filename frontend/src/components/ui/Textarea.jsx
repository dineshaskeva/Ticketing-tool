import { forwardRef, useId } from 'react'
import { cn } from '@/utils/helpers/cn'

export const Textarea = forwardRef(function Textarea(
  { label, error, hint, className = '', rows = 4, id, ...props },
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
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn(
          'textarea',
          error ? 'field-invalid' : 'edge-hover',
          className
        )}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
      {error && <p className="error-text">{error}</p>}
      {!error && hint && <p className="text-small-muted">{hint}</p>}
    </div>
  )
})
