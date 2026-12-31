import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Save, Users } from 'lucide-react'
import { Button, Toggle } from '@/components/ui'
import { usePlatformStore } from '@/store/platformStore'

export default function PlatformSettingsPage() {
  const navigate = useNavigate()
  const settings = usePlatformStore((s) => s.settings)
  const updateSettings = usePlatformStore((s) => s.updateSettings)

  const [brandName, setBrandName] = useState(settings.brandName)
  const [currency, setCurrency] = useState(settings.currency)
  const [timezone, setTimezone] = useState(settings.timezone)
  const [trialDays, setTrialDays] = useState(String(settings.trialDays))
  const [allowSelfServe, setAllowSelfServe] = useState(settings.allowSelfServe)
  const [rollouts, setRollouts] = useState(() => ({
    aiTriageSuggestions: settings.rollouts?.aiTriageSuggestions ?? true,
    whatsappAutoRouting: settings.rollouts?.whatsappAutoRouting ?? true,
    customerPortalCsat: settings.rollouts?.customerPortalCsat ?? true,
    strictSlaBreachAlerts: settings.rollouts?.strictSlaBreachAlerts ?? true,
    proformaGstAutoCalc: settings.rollouts?.proformaGstAutoCalc ?? true,
  }))

  const handleSave = () => {
    updateSettings({
      brandName: brandName.trim() || 'AskEva Ticketing Cloud',
      currency,
      timezone,
      trialDays: Number(trialDays) || 14,
      allowSelfServe,
      rollouts,
    })
  }

  return (
    <div className="stack-xl">
      <div>
        <div className="stat-label">
          Super Admin <span className="dot-separator">/</span>{' '}
          <span className="text-medium-weight-title">Settings</span>
        </div>
        <h1 className="page-title">Platform Settings</h1>
        <p className="page-subtitle">
        </p>
      </div>

      <div className="stack-lg">
          <div className="platform-settings-global-saa-defaults-grid">
            {/* Global SaaS Defaults */}
            <div className="card-roomy">
              <h2 className="section-title">Global SaaS Defaults</h2>

            <div className="stack-md">
              <div>
                <label className="field-label">
                  <span className="platform-settings-label">*</span>Platform Brand Name
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="platform-settings-brand-name-input"
                />
              </div>

              <div className="form-grid-wide">
                <div>
                  <label className="field-label">
                    Default Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="platform-settings-currency-select"
                  >
                    <option>INR (₹) — India-First</option>
                    <option>USD ($) — Global</option>
                    <option>AED (د.إ) — UAE</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">
                    Default Timezone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="platform-settings-currency-select"
                  >
                    <option>Asia/Kolkata (IST)</option>
                    <option>UTC</option>
                    <option>Asia/Dubai (GST)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="field-label">
                  Free Trial Duration (Days)
                </label>
                <input
                  type="number"
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="platform-settings-brand-name-input"
                />
              </div>

              <div className="platform-settings-allow-self-serve-stack">
                <div className="text-small-semibold-body">
                  Allow Self-Serve Business Onboarding
                </div>
                <Toggle checked={allowSelfServe} onChange={setAllowSelfServe} />
              </div>

              <div className="platform-settings-internal-support-team-bar">
                <div>
                  <div className="text-small-semibold-title">Internal Support Team</div>
                  <div className="text-tiny-muted">Manage ASKEVA internal platform-support employees</div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Users className="icon-sm" />}
                  rightIcon={<ArrowRight className="icon-sm" />}
                  onClick={() => navigate('/superadmin/support-team')}
                >
                  Manage Team
                </Button>
              </div>
            </div>
            </div>

            {/* Controlled Feature Rollouts (Right Card) */}
            <div className="card-roomy">
              <div>
                <h2 className="section-title">Controlled Feature Rollouts</h2>
                <p className="text-small-muted-spaced">
                  Enable or stage platform-wide capabilities across tenant workspaces
                </p>
              </div>
              <div className="divided-list">
                {[
                  {
                    key: 'aiTriageSuggestions',
                    label: 'AI Triage & Priority Hints',
                    desc: 'Suggest ticket priority and category during agent triage',
                  },
                  {
                    key: 'whatsappAutoRouting',
                    label: 'WhatsApp Business Auto-Routing',
                    desc: 'Route inbound WhatsApp messages directly to tenant queues',
                  },
                  {
                    key: 'customerPortalCsat',
                    label: 'Customer Portal CSAT Surveys',
                    desc: 'Prompt customers for 5-star ratings upon ticket resolution',
                  },
                  {
                    key: 'strictSlaBreachAlerts',
                    label: 'Strict SLA Breach Alerts',
                    desc: 'Notify Managers when tickets reach 80% of SLA deadline',
                  },
                  {
                    key: 'proformaGstAutoCalc',
                    label: 'Proforma GST Auto-Calculation',
                    desc: 'Automatically compute 18% GST on SaaS proforma invoices',
                  },
                ].map((item) => (
                  <div key={item.key} className="platform-settings-label-bar">
                    <div>
                      <div className="text-small-semibold-title">{item.label}</div>
                      <div className="text-tiny-muted-spaced">{item.desc}</div>
                    </div>
                    <Toggle
                      checked={Boolean(rollouts[item.key])}
                      onChange={(val) => setRollouts((prev) => ({ ...prev, [item.key]: val }))}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="wrap-row-lg">
            <button
              type="button"
              onClick={handleSave}
              className="platform-settings-save-button"
            >
              <Save className="icon-md" /> Save Platform Settings
            </button>
          </div>
      </div>
    </div>
  )
}
