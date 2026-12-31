import { Form as AntForm } from 'antd'

/** `onSubmit` gets an event-like object, so handlers may call e.preventDefault(). */
export function Form({ id, onSubmit, children, ...props }) {
  const handleFinish = () => onSubmit?.({ preventDefault() {}, stopPropagation() {} })

  return (
    <AntForm name={id} layout="vertical" onFinish={handleFinish} {...props}>
      {children}
    </AntForm>
  )
}
