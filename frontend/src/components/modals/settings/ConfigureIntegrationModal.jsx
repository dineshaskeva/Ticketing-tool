import { Button, Form, Input, Modal, Select, Toggle } from '@/components/elements'
import { cn } from '@/utils/helpers/cn'
import { Eye, EyeOff } from 'lucide-react'
import { getIntegrationFieldLabels } from '@/utils/entities/integrationUtils'

const SECRET_KEYS = new Set([
  'keySecret',
  'webhookSecret',
  'accessToken',
  'webhookVerifyToken',
  'verifyToken',
  'clientSecret',
])

const FIELD_LABELS = getIntegrationFieldLabels()

export function ConfigureIntegrationModal({
  configTarget,
  setConfigTarget,
  draftConfig,
  setDraftConfig,
  draftEnabled,
  setDraftEnabled,
  revealedKeys,
  setRevealedKeys,
  handleSaveConfig,
}) {
  return (
    <Modal
      open={Boolean(configTarget)}
      onClose={() => setConfigTarget(null)}
      title={`Configure ${configTarget?.name || ''}`}
      description={configTarget?.purpose}
      size="lg"
    >
      {configTarget && (
        <Form onSubmit={handleSaveConfig} className="stack-md">
          <div className="grid-1 gap-4 border-bottom-light pb-2 align-center platform-integrations-enabled-grid">
            <div>
              <div className="text-small text-semibold mb-1-5-body">
                Enabled <span className="text-faint normal">(optional)</span>
              </div>
              <Toggle checked={draftEnabled} onChange={setDraftEnabled} />
            </div>

            {configTarget.id === 'int-razorpay' && (
              <div>
                <div className="text-small text-semibold mb-1-5-body">
                  Mode <span className="text-faint normal">(optional)</span>
                </div>
                <div className="rounded-3-border overflow-hidden inline-flex">
                  {['Test', 'Live'].map((m) => (
                    <Button
                      key={m}
                      variant="plain"
                      onClick={() => setDraftConfig((prev) => ({ ...prev, mode: m }))}
                      className={cn(
                        'text-small text-semibold clickable smooth platform-integrations-draft-config-button',
                        draftConfig.mode === m
                          ? 'border-secondary text-primary-dark bg-primary-50'
                          : 'text-secondary bg-surface hover-bg-surface-muted'
                      )}
                    >
                      {m}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {configTarget.id === 'int-whatsapp' && (
              <Select
                label="Provider (optional)"
                value={draftConfig.provider || 'Meta Cloud API'}
                onChange={(e) => setDraftConfig((prev) => ({ ...prev, provider: e.target.value }))}
                options={[
                  { value: 'Meta Cloud API', label: 'Meta Cloud API' },
                  { value: 'Gupshup', label: 'Gupshup' },
                  { value: 'WATI', label: 'WATI' },
                ]}
              />
            )}
          </div>

          {configTarget.id === 'int-razorpay' && (
            <div>
              <div className="text-small text-semibold mb-1-5-body">
                Auto-Capture <span className="text-faint normal">(optional)</span>
              </div>
              <Toggle
                checked={Boolean(draftConfig.autoCapture)}
                onChange={(val) => setDraftConfig((prev) => ({ ...prev, autoCapture: val }))}
              />
            </div>
          )}

          <div className="grid-1 gap-4 form-grid-wide">
            {Object.entries(draftConfig)
              .filter(([key]) => !['mode', 'autoCapture', 'provider'].includes(key))
              .map(([key, val]) => {
                const isSecret = SECRET_KEYS.has(key)
                const shown = Boolean(revealedKeys[key])
                return (
                  <div key={key}>
                    <label className="text-small block text-semibold mb-1-5-body">
                      {FIELD_LABELS[key] || key}{' '}
                      <span className="text-faint normal">(optional)</span>
                    </label>
                    <div className="anchor">
                      <Input
                        bare
                        type={isSecret && !shown ? 'password' : 'text'}
                        value={val ?? ''}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={`Enter ${FIELD_LABELS[key] || key}...`}
                        className="full-width platform-integrations-draft-config-input"
                      />
                      {isSecret && (
                        <Button
                          variant="plain"
                          onClick={() =>
                            setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className="hover-body text-faint clickable top-2-5 absolute platform-integrations-toggle-secret-visibility-button"
                          aria-label="Toggle secret visibility"
                        >
                          {shown ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
          </div>

          <div className="justify-end flex-gap-2 pt-3-border-top-light">
            <Button variant="secondary" type="button" onClick={() => setConfigTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save {configTarget.name}
            </Button>
          </div>
        </Form>
      )}
    </Modal>
  )
}
