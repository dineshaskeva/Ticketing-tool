import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/elements/Button'
import { Modal } from '@/components/elements/Modal'

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description = 'Please confirm to continue.',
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
      title={title}
      tone={variant === 'danger' ? 'danger' : 'primary'}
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
      <div className="row gap-3-5">
        <div
          className={`confirm-dialog-icon-box ${
            variant === 'danger' ? 'confirm-dialog-icon-box-danger' : 'confirm-dialog-icon-box-not-danger'
          }`}
        >
          <AlertTriangle className="icon-lg" />
        </div>
        <p className="text-body text-secondary">{description}</p>
      </div>
    </Modal>
  )
}
