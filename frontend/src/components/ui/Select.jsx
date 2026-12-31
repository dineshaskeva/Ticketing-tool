import { forwardRef, useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils/helpers/cn'

export const Select = forwardRef(function Select(
  { label, error, hint, options = [], placeholder, className = '', wrapperClassName = '', id, children, ...props },
  ref
) {
  const autoId = useId()
  const selectId = id || autoId

  return (
    <div className={cn('field-stack-full', wrapperClassName)}>
      {label && (
        <label htmlFor={selectId} className="field-label-large-flat">
          {label}
          {props.required && <span className="required-mark-spaced">*</span>}
        </label>
      )}
      <div className="anchor">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'select',
            error ? 'field-invalid' : 'edge-hover',
            className
          )}
          aria-invalid={error ? 'true' : undefined}
          {...props}
        >
          {placeholder && (
            <option value="">{placeholder}</option>
          )}
          {options.length > 0
            ? options.map((opt) =>
                typeof opt === 'string' ? (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ) : (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                    {opt.label}
                  </option>
                )
              )
            : children}
        </select>
        <ChevronDown className="select-chevron-down-icon" />
      </div>
      {error && <p className="error-text">{error}</p>}
      {!error && hint && <p className="text-small-muted">{hint}</p>}
    </div>
  )
})
