import { Drawer as AntDrawer } from 'antd'

const WIDTHS = { sm: 448, md: 512, lg: 672, xl: 1024 }

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  headerRight,
  footer,
  size = 'md',
  children,
  className = '',
}) {
  return (
    <AntDrawer
      open={Boolean(open)}
      onClose={onClose}
      size={WIDTHS[size] || WIDTHS.md}
      closable={{ placement: 'end' }}
      destroyOnHidden
      title={
        <>
          {title}
          {subtitle && <div className="text-body text-muted normal-weight mt-0-5">{subtitle}</div>}
        </>
      }
      extra={headerRight}
      footer={footer ? <div className="row justify-end gap-3">{footer}</div> : null}
      className={className}
    >
      {children}
    </AntDrawer>
  )
}
