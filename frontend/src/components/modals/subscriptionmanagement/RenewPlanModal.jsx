import { useState } from 'react'
import { Alert } from 'antd'
import { useDispatch } from 'react-redux'
import { Button, Modal, PlanBadge } from '@/components/elements'
import { requestPlanRenewal } from '@/redux/slices/platformSlice'
import { getRenewedUntil } from '@/services/tenantService'
import { formatDate, formatINR } from '@/utils/helpers/formatters'

/** Renews the same plan. No approval is needed, so ASKEVA sends the invoice straight away. */
export function RenewPlanModal({ open, tenant, plan, price, onClose }) {
  const dispatch = useDispatch()
  const [error, setError] = useState('')
  const cycle = tenant.billingCycle || 'Monthly'

  const close = () => {
    setError('')
    onClose()
  }
  const handleRenew = () => {
    const res = dispatch(requestPlanRenewal(tenant.id))
    if (res.ok) close()
    else setError(res.error)
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Renew Plan"
      description="Same plan, so no approval is needed."
      footer={
        <>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button onClick={handleRenew}>Request Renewal Invoice</Button>
        </>
      }
    >
      <div className="stack-md text-small">
        {error && <Alert type="error" showIcon title={error} />}
        <div className="stack-sm rounded-3-border p-4-bg-surface-muted">
          {[
            ['Plan', <PlanBadge key="plan" name={plan.name} />],
            ['Billing Cycle', cycle],
            ['Price (before GST)', formatINR(price)],
            ['Current End Date', formatDate(tenant.renewalDate)],
            ['New End Date', formatDate(getRenewedUntil(tenant.renewalDate, cycle))],
          ].map(([label, value]) => (
            <div key={label} className="between flex gap-3">
              <span className="text-muted">{label}</span>
              <strong className="text-strong">{value}</strong>
            </div>
          ))}
        </div>
        <p className="text-muted">
          ASKEVA sends the invoice to Invoices &amp; Payments. Your plan is extended once the payment is verified.
        </p>
      </div>
    </Modal>
  )
}
