import { Checkbox as AntCheckbox } from 'antd'

/** `onChange` gets true or false. */
export function Checkbox({ checked = false, onChange, label, children, ...props }) {
  return (
    <AntCheckbox
      checked={checked}
      onChange={(e) => onChange?.(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      {...props}
    >
      {label || children}
    </AntCheckbox>
  )
}
