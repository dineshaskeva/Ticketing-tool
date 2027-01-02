import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Button, Form, Input, Modal, Select, Textarea } from '@/components/elements'
import { addIntegration } from '@/redux/slices/platformSlice'
import { BUSINESS_CATEGORY } from '@/utils/entities/integrationUtils'

function AddForm({ isBusiness, initialName, onClose }) {
  const dispatch = useDispatch()
  const [form, setForm] = useState({
    name: initialName || '',
    category: isBusiness ? BUSINESS_CATEGORY : 'lead_gen',
    purpose: '',
    tags: '',
    endpoint: '',
  })
  const [error, setError] = useState('')
  const field = (key) => ({ value: form[key], onChange: (e) => setForm((prev) => ({ ...prev, [key]: e.target.value })) })

  const handleSubmit = () => {
    const res = dispatch(addIntegration({
      name: form.name,
      category: form.category,
      purpose: form.purpose,
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      config: { ...(form.endpoint.trim() && { webhookUrl: form.endpoint.trim() }), apiKey: '' },
    }))
    if (res.ok) onClose()
    else setError(res.error)
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      <Input label="Integration Name" placeholder="e.g. Zoho Desk" error={error} required {...field('name')} />
      {!isBusiness && (
        <Select
          label="Category"
          options={[
            { value: 'lead_gen', label: 'Lead Generation' },
            { value: 'payment', label: 'Payment Gateway' },
          ]}
          {...field('category')}
        />
      )}
      <Textarea label="Description" placeholder="What this integration does" rows={2} {...field('purpose')} />
      <div className="grid-1 gap-4 form-grid">
        <Input label="Tags" placeholder="e.g. REST API, Webhook" hint="Separate tags with commas." {...field('tags')} />
        <Input label="Webhook URL" placeholder="https://api.example.com/webhook" {...field('endpoint')} />
      </div>
      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">Add Integration</Button>
      </div>
    </Form>
  )
}

/** The Super Admin adds an integration, for the platform or for the businesses (`isBusiness`). */
export function AddIntegrationModal({ open, isBusiness, initialName, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isBusiness ? 'Add Business Integration' : 'Add Platform Integration'}
      description={isBusiness ? 'Business owners can connect it, or request it if their plan does not include it.' : 'Used by ASKEVA only.'}
      size="md"
    >
      <AddForm isBusiness={isBusiness} initialName={initialName} onClose={onClose} />
    </Modal>
  )
}
