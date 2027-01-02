import { useState } from 'react'
import { Ban } from 'lucide-react'
import { useDispatch } from 'react-redux'
import { Button, ConfirmDialog, Form, Modal, Textarea } from '@/components/elements'
import { toggleTenantStatus } from '@/redux/slices/platformSlice'

const MAX_LENGTH = 300

function SuspendForm({ tenant, onClose }) {
  const dispatch = useDispatch()
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = () => {
    if (!reason.trim()) {
      setError('Enter a reason to suspend this business.')
      return
    }
    dispatch(toggleTenantStatus(tenant.id, reason))
    onClose()
  }

  return (
    <Form onSubmit={handleSubmit} noValidate className="stack-md">
      <Textarea
        label="Reason"
        placeholder="Why is this business being suspended?"
        rows={3}
        maxLength={MAX_LENGTH}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value)
          setError('')
        }}
        error={error}
        required
        autoFocus
      />
      <div className="row justify-end gap-2-5">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="danger" leftIcon={<Ban className="icon-md" />}>Suspend</Button>
      </div>
    </Form>
  )
}

/** Suspend a business, which needs a reason, or confirm to reactivate a suspended one. */
export function SuspendBusinessModal({ tenant, onClose }) {
  const dispatch = useDispatch()

  if (tenant?.status === 'suspended') {
    return (
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={() => {
          dispatch(toggleTenantStatus(tenant.id))
          onClose()
        }}
        title={`Reactivate ${tenant.name}?`}
        description="This will restore workspace access for the organization and its users."
        confirmLabel="Reactivate"
        variant="primary"
      />
    )
  }

  return (
    <Modal
      open={Boolean(tenant)}
      onClose={onClose}
      tone="danger"
      title={`Suspend ${tenant?.name}?`}
      description="Its users lose access until you reactivate it."
    >
      {tenant && <SuspendForm tenant={tenant} onClose={onClose} />}
    </Modal>
  )
}
