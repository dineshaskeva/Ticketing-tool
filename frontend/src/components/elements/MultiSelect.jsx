import { useId } from 'react'
import { Select as AntSelect } from 'antd'
import { Field } from '@/components/elements/Field'

/** Pick several options. `value` is an array of texts and `onChange` gets the new array. */
export function MultiSelect({ label, error, hint, options = [], value = [], onChange, id, className = '', ...props }) {
  const autoId = useId()
  const selectId = id || autoId

  return (
    <Field id={selectId} label={label} required={props.required} error={error} hint={hint} className={className}>
      <AntSelect
        {...props}
        id={selectId}
        mode="multiple"
        value={value}
        onChange={onChange}
        options={options.map((option) => (typeof option === 'string' ? { value: option, label: option } : option))}
        optionFilterProp="label"
        allowClear
        status={error ? 'error' : undefined}
        className="full-width"
      />
    </Field>
  )
}
