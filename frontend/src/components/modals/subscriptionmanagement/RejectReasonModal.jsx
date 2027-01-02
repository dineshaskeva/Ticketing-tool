import { useState } from 'react'
import { Button, Form, Modal, Textarea } from '@/components/elements'

function ReasonForm({ confirmLabel, placeholder, onReject, onClose }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = () => {
    const res = onReject(reason)
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      <Textarea
        label="Reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        hint="The business owner will see this reason."
        error={error}
        rows={3}
        required
      />
      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" type="submit">{confirmLabel}</Button>
      </div>
    </Form>
  )
}

/** Asks why something is rejected. `onReject(reason)` returns { ok, error }. */
export function RejectReasonModal({ open, title, onClose, ...form }) {
  return (
    <Modal open={open} onClose={onClose} title={title} tone="danger">
      <ReasonForm onClose={onClose} {...form} />
    </Modal>
  )
}
