import { Modal as AntModal } from 'antd'

const WIDTHS = { sm: 384, md: 448, lg: 512, xl: 672, '2xl': 768 }

export function Modal({ open, onClose, title, description, footer, size = 'md', children, className = '' }) {
  return (
    <AntModal
      open={Boolean(open)}
      onCancel={onClose}
      closable={Boolean(onClose)}
      centered
      destroyOnHidden
      width={WIDTHS[size] || WIDTHS.md}
      title={
        (title || description) && (
          <>
            {title}
            {description && <p className="text-body text-muted normal-weight mt-0-5">{description}</p>}
          </>
        )
      }
      footer={footer ? <div className="row justify-end wrap gap-2-5">{footer}</div> : null}
      className={className}
      classNames={{ body: 'modal-body' }}
    >
      {children}
    </AntModal>
  )
}
