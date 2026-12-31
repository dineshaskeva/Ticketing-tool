import { forwardRef, useId } from 'react'
import { Input as AntInput } from 'antd'
import { Field } from '@/components/elements/Field'

/** `bare` leaves out the label / error wrapper, for use inside a custom layout. */
export const Textarea = forwardRef(function Textarea(
  { label, error, hint, bare = false, className = '', rows = 4, id, ...props },
  ref
) {
  const autoId = useId()
  const inputId = id || autoId

  const control = (
    <AntInput.TextArea
      ref={ref}
      id={inputId}
      rows={rows}
      status={error ? 'error' : undefined}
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
