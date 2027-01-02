import { Modal as AntModal } from 'antd'
import { cn } from '@/utils/helpers/cn'

const WIDTHS = { sm: 384, md: 448, lg: 512, xl: 672, '2xl': 768 }

/** Dialog with a coloured header. `tone`: primary (green) or danger (red). */
export function Modal({
  open,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  tone = 'primary',
  children,
  className = '',
}) {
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
            {description && <p className="modal-description">{description}</p>}
          </>
        )
      }
      footer={footer ? <div className="row justify-end wrap gap-2-5">{footer}</div> : null}
      className={cn('app-modal', `app-modal-${tone}`, className)}
      classNames={{
        container: 'modal-container',
        header: 'modal-header',
        body: 'modal-body',
        footer: 'modal-footer',
      }}
    >
      {children}
    </AntModal>
  )
}
