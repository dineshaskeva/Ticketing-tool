import { useId } from 'react'
import { InputNumber } from 'antd'
import { Field } from '@/components/elements/Field'

const keepDigits = (text) => String(text ?? '').replace(/[^\d.]/g, '')

const formatNumber = (value, { userTyping, input }) => {
  if (userTyping) return keepDigits(input)
  return value === '' || value === null || value === undefined ? '' : Number(value).toLocaleString('en-IN')
}

/** Whole numbers from 0 up; a minus sign cannot be typed. `onChange` gets a number, or null when empty. */
export function NumberInput({ label, error, hint, required = false, id, ...props }) {
  const autoId = useId()
  const inputId = id || autoId
  return (
    <Field id={inputId} label={label} required={required} error={error} hint={hint}>
      <InputNumber
        id={inputId}
        min={0}
        max={999999999}
        precision={0}
        inputMode="numeric"
        parser={keepDigits}
        formatter={formatNumber}
        status={error ? 'error' : undefined}
        aria-required={required}
        aria-invalid={error ? 'true' : undefined}
        className="full-width"
        {...props}
      />
    </Field>
  )
}
