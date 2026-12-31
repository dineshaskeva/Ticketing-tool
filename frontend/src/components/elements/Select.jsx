import { Children, Fragment, isValidElement, useId } from 'react'
import { Select as AntSelect } from 'antd'
import { Field, RequiredCheck } from '@/components/elements/Field'
import { cn } from '@/utils/helpers/cn'

const toText = (node) => Children.toArray(node).join('')

/** Turn <option> / <optgroup> children into Ant Design options. */
function optionsFromChildren(children) {
  return Children.toArray(children).flatMap((child) => {
    if (!isValidElement(child)) return []
    const { props } = child
    if (child.type === Fragment) return optionsFromChildren(props.children)
    if (child.type === 'optgroup') {
      return [{ label: props.label, title: props.label, options: optionsFromChildren(props.children) }]
    }
    const label = toText(props.children)
    return [{ value: String(props.value ?? label), label, disabled: props.disabled }]
  })
}

const normalizeOption = (option) =>
  typeof option === 'string' ? { value: option, label: option } : { ...option, value: String(option.value) }

/**
 * Give it `options` or <option> children. `onChange` gets { target: { value } }, like a
 * normal select. `bare` leaves out the label / error wrapper.
 */
export function Select({
  label,
  error,
  hint,
  options = [],
  placeholder,
  bare = false,
  className = '',
  wrapperClassName = '',
  id,
  children,
  value,
  onChange,
  required = false,
  name,
  ...props
}) {
  const autoId = useId()
  const selectId = id || autoId
  const items = options.length > 0 ? options.map(normalizeOption) : optionsFromChildren(children)
  const text = value === undefined || value === null ? '' : String(value)
  const hasEmptyOption = items.some((item) => item.value === '')
  const emit = (next) => onChange?.({ target: { name, value: next ?? '' } })

  const control = (
    <AntSelect
      {...props}
      id={selectId}
      value={text === '' && !hasEmptyOption ? undefined : text}
      onChange={emit}
      options={items}
      placeholder={placeholder}
      allowClear={Boolean(placeholder) && !required}
      status={error ? 'error' : undefined}
      popupMatchSelectWidth={false}
      popupRender={(menu) => <div onClick={(e) => e.stopPropagation()}>{menu}</div>}
      className={cn(!bare && 'full-width', className)}
    />
  )

  if (bare) return control
  return (
    <Field
      id={selectId}
      label={label}
      required={required}
      error={error}
      hint={hint}
      className={wrapperClassName}
    >
      <div className="anchor">
        {control}
        {required && <RequiredCheck value={text} disabled={props.disabled} />}
      </div>
    </Field>
  )
}
