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
        <label htmlFor={selectId} className="text-body block medium text-body-2">
          {label}
          {props.required && <span className="required-mark required-mark-spaced">*</span>}
        </label>
      )}
      <div className="anchor">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'input select',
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
        <ChevronDown className="icon-md text-faint pointer-events-none absolute select-chevron-down-icon" />
      </div>
      {error && <p className="text-small text-danger-600">{error}</p>}
      {!error && hint && <p className="text-small text-muted">{hint}</p>}
    </div>
  )
})
