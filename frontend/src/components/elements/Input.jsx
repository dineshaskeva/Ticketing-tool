import { forwardRef, useId } from 'react'
import { Input as AntInput } from 'antd'
import { DateInput, isDateType } from '@/components/elements/DateInput'
import { Field } from '@/components/elements/Field'

/** `bare` leaves out the label / error wrapper, for inputs placed inside a custom layout. */
export const Input = forwardRef(function Input(
  { label, error, hint, leftIcon, rightSlot, bare = false, className = '', id, type = 'text', ...props },
  ref
) {
  const autoId = useId()
  const inputId = id || autoId
  const status = error ? 'error' : undefined

  const control = isDateType(type) ? (
    <DateInput id={inputId} type={type} status={status} className={className} {...props} />
  ) : (
    <AntInput
      ref={ref}
      id={inputId}
      type={type}
      prefix={leftIcon}
      suffix={rightSlot}
      status={status}
      aria-invalid={error ? 'true' : undefined}
      className={className}
      {...props}
    />
  )

  if (bare) return control
  return (
    <Field id={inputId} label={label} required={props.required} error={error} hint={hint}>
      {control}
    </Field>
  )
})
