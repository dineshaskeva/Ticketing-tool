import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="confirm-dialog-title-row">
        <div
          className={`confirm-dialog-icon-box ${
            variant === 'danger' ? 'confirm-dialog-icon-box-danger' : 'confirm-dialog-icon-box-not-danger'
          }`}
        >
          <AlertTriangle className="icon-lg" />
        </div>
        <div>
          <h3 className="section-title-soft">{title}</h3>
          {description && <p className="page-subtitle-spaced">{description}</p>}
        </div>
      </div>
    </Modal>
  )
}
