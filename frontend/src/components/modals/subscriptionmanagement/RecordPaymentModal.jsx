import { useState } from 'react'
import dayjs from 'dayjs'
import { useDispatch } from 'react-redux'
import { Button, Form, Input, Modal, Select } from '@/components/elements'
import { recordInvoicePayment } from '@/redux/slices/platformSlice'
import { formatINR } from '@/utils/helpers/formatters'

const METHODS = ['Bank Transfer', 'UPI', 'Cheque', 'Cash', 'Card']

function PaymentForm({ invoice, onClose }) {
  const dispatch = useDispatch()
  const today = dayjs().format('YYYY-MM-DD')
  const [method, setMethod] = useState(METHODS[0])
  const [date, setDate] = useState(today)
  const [transactionRef, setTransactionRef] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = () => {
    const res = dispatch(recordInvoicePayment(invoice.id, { method, date, transactionRef }))
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      <div className="stack-tight text-small rounded-3-border p-3-5 bg-surface-muted">
        {[
          ['Invoice Number', invoice.number],
          ['Business', invoice.business],
          ['Plan', `${invoice.plan} (${invoice.cycle})`],
          ['Amount', formatINR(invoice.amount)],
        ].map(([label, value]) => (
          <div key={label} className="between flex gap-3">
            <span className="text-muted">{label}</span>
            <strong className="text-strong">{value}</strong>
          </div>
        ))}
      </div>
      <div className="grid-1 gap-3 form-grid">
        <Select label="Payment Method" value={method} onChange={(e) => setMethod(e.target.value)} options={METHODS} />
        <Input label="Payment Date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} required />
      </div>
      <Input
        label="Transaction Ref / Receipt No."
        value={transactionRef}
        onChange={(e) => setTransactionRef(e.target.value)}
        placeholder="e.g., UTR-98234101"
        error={error}
        required
      />
      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">Record &amp; Activate</Button>
      </div>
    </Form>
  )
}

/** The Super Admin records a payment received outside the portal. */
export function RecordPaymentModal({ invoice, onClose }) {
  return (
    <Modal
      open={Boolean(invoice)}
      onClose={onClose}
      title="Record Payment"
      description="Marks the invoice as paid and activates the plan."
    >
      {invoice && <PaymentForm invoice={invoice} onClose={onClose} />}
    </Modal>
  )
}
