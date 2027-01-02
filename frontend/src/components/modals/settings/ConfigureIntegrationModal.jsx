import { useState } from 'react'
import { Segmented } from 'antd'
import { useDispatch } from 'react-redux'
import { Eye, EyeOff } from 'lucide-react'
import { Button, Form, Input, Modal, Select, Toggle } from '@/components/elements'
import { updateIntegrationConfig } from '@/redux/slices/platformSlice'
import { getIntegrationFieldLabels } from '@/utils/entities/integrationUtils'

const SECRET_KEYS = new Set([
  'apiKey',
  'keySecret',
  'webhookSecret',
  'accessToken',
  'webhookVerifyToken',
  'verifyToken',
  'clientSecret',
])

// Shown above the other fields with their own controls
const SPECIAL_KEYS = ['mode', 'autoCapture', 'provider']

const FIELD_LABELS = getIntegrationFieldLabels()

/** Fields that older saved integrations may not have yet. */
const EXTRA_FIELDS = {
  'int-razorpay': {
    mode: 'Test',
    autoCapture: true,
    keyId: '',
    keySecret: '',
    webhookSecret: '',
    merchantName: 'AskEva Ticketing Cloud',
    webhookCallbackUrl: 'https://api.askeva.app/webhooks/razorpay',
    backendApiUrl: 'https://api.askeva.app/billing/razorpay',
  },
  'int-whatsapp': {
    provider: 'Meta Cloud API',
    countryCode: '+91',
    apiBaseUrl: 'https://graph.facebook.com/v21.0',
    phoneNumberId: '',
    businessAccountId: '',
    defaultTemplate: 'subscription_update',
    accessToken: '',
    webhookVerifyToken: '',
  },
}

function SecretInput({ label, ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <Input
      {...props}
      label={label}
      type={shown ? 'text' : 'password'}
      autoComplete="new-password"
      rightSlot={
        <Button variant="plain" className="text-faint hover-body clickable" onClick={() => setShown(!shown)} aria-label={`${shown ? 'Hide' : 'Show'} ${label}`}>
          {shown ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
        </Button>
      }
    />
  )
}

function ConfigureForm({ item, onClose }) {
  const dispatch = useDispatch()
  const [enabled, setEnabled] = useState(item.configured ? Boolean(item.enabled) : true)
  const [config, setConfig] = useState({ ...EXTRA_FIELDS[item.id], ...item.config })
  const set = (key, value) => setConfig((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = () => {
    dispatch(updateIntegrationConfig(item.id, config, enabled))
    onClose()
  }

  return (
    <Form onSubmit={handleSubmit} className="stack-md">
      <div className="integration-switches">
        <Toggle checked={enabled} onChange={setEnabled} label="Turned on" />
        {'autoCapture' in config && (
          <Toggle checked={Boolean(config.autoCapture)} onChange={(value) => set('autoCapture', value)} label="Auto-capture payments" />
        )}
        {'mode' in config && (
          <Segmented value={config.mode} onChange={(value) => set('mode', value)} options={['Test', 'Live']} aria-label="Mode" />
        )}
      </div>

      <div className="grid-1 gap-4 form-grid">
        {item.id === 'int-whatsapp' && (
          <Select
            label="Provider"
            value={config.provider}
            onChange={(e) => set('provider', e.target.value)}
            options={['Meta Cloud API', 'Gupshup', 'WATI']}
          />
        )}
        {Object.keys(config)
          .filter((key) => !SPECIAL_KEYS.includes(key) || (key === 'provider' && item.id !== 'int-whatsapp'))
          .map((key) => {
            const label = FIELD_LABELS[key] || key
            const Control = SECRET_KEYS.has(key) ? SecretInput : Input
            return <Control key={key} label={label} value={config[key] ?? ''} onChange={(e) => set(key, e.target.value)} placeholder={`Enter ${label}`} />
          })}
      </div>

      <div className="justify-end flex-gap-2">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit">Save</Button>
      </div>
    </Form>
  )
}

/** Connection settings of one integration. Open while `item` is set. */
export function ConfigureIntegrationModal({ item, onClose }) {
  return (
    <Modal open={Boolean(item)} onClose={onClose} title={`Configure ${item?.name || ''}`} description={item?.purpose} size="lg">
      {item && <ConfigureForm item={item} onClose={onClose} />}
    </Modal>
  )
}
