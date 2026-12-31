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
        <label htmlFor={inputId} className="text-body block medium text-body-2">
          {label}
          {props.required && <span className="required-mark required-mark-spaced">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        className={cn(
          'input input-area textarea',
          error ? 'field-invalid' : 'edge-hover',
          className
        )}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
      {error && <p className="text-small text-danger-600">{error}</p>}
      {!error && hint && <p className="text-small text-muted">{hint}</p>}
    </div>
  )
})
