import { useState } from 'react'
import { Alert, Radio } from 'antd'
import { useDispatch, useSelector } from 'react-redux'
import { Badge, Button, Form, Input, IntegrationIcon, Modal, Textarea } from '@/components/elements'
import { submitIntegrationRequest } from '@/redux/slices/platformSlice'

const OTHER = 'other'

function RequestForm({ integrations, initialId, onClose }) {
  const dispatch = useDispatch()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const locked = integrations.filter((item) => item.access)
  const canPick = locked.some((item) => item.id === initialId && item.access === 'locked')
  const [picked, setPicked] = useState(canPick ? initialId : locked.length ? '' : OTHER)
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const isOther = picked === OTHER

  const handleSubmit = () => {
    const res = dispatch(submitIntegrationRequest({
      tenantId: currentUser.companyId,
      integrationId: isOther ? null : picked,
      name: isOther ? name : undefined,
      notes,
    }))
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      {error && <Alert type="error" showIcon title={error} />}

      <div>
        <div className="text-small text-semibold text-body-2 mb-2">Select Integration</div>
        <Radio.Group value={picked} onChange={(e) => setPicked(e.target.value)} className="plan-options" aria-label="Integration">
          {locked.map((item) => (
            <Radio key={item.id} value={item.id} disabled={item.access === 'pending'} className="plan-option">
              <span className="row gap-3">
                <IntegrationIcon id={item.id} />
                <span className="can-shrink integration-card-title">
                  <strong className="text-strong block">{item.name}</strong>
                  <span className="text-small text-muted">{item.purpose}</span>
                </span>
                {item.access === 'pending' && <Badge tone="amber">Requested</Badge>}
              </span>
            </Radio>
          ))}
          <Radio value={OTHER} className="plan-option">
            <span className="row gap-3">
              <IntegrationIcon />
              <span className="can-shrink">
                <strong className="text-strong block">New integration</strong>
                <span className="text-small text-muted">Ask for an app that is not in the list</span>
              </span>
            </span>
          </Radio>
        </Radio.Group>
      </div>

      {isOther && (
        <Input label="Integration Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zoho Desk" required />
      )}
      <Textarea
        label="Why do you need it? (Optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="How your team will use this integration"
        rows={3}
      />

      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={!picked || (isOther && !name.trim())}>Submit for Approval</Button>
      </div>
    </Form>
  )
}

/** The business owner asks for an integration here. ASKEVA approves it. `integrations` come from useBusinessIntegrations. */
export function RequestIntegrationModal({ open, integrations, initialId, onClose }) {
  return (
    <Modal open={open} onClose={onClose} title="Request an Integration" description="ASKEVA reviews your request before you can connect it." size="lg">
      <RequestForm integrations={integrations} initialId={initialId} onClose={onClose} />
    </Modal>
  )
}
