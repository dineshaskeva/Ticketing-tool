import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { Modal } from '@/components/elements/Modal'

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
      <div className="row-top gap-3-5">
        <div
          className={`confirm-dialog-icon-box ${
            variant === 'danger' ? 'confirm-dialog-icon-box-danger' : 'confirm-dialog-icon-box-not-danger'
          }`}
        >
          <AlertTriangle className="icon-lg" />
        </div>
        <div>
          <h3 className="text-large text-semibold text-strong-2">{title}</h3>
          {description && <p className="text-body text-secondary mt-1">{description}</p>}
        </div>
      </div>
    </Modal>
  )
}
