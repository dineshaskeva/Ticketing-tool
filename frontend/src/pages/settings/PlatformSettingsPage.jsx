import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Save, Users } from 'lucide-react'
import { Button, Input, Select, Toggle } from '@/components/elements'
import { useDispatch, useSelector } from 'react-redux'
import { updateSettings } from '@/redux/slices/platformSlice'

export default function PlatformSettingsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const settings = useSelector((s) => s.platform.settings)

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
    dispatch(updateSettings({
      brandName: brandName.trim() || 'AskEva Ticketing Cloud',
      currency,
      timezone,
      trialDays: Number(trialDays) || 14,
      allowSelfServe,
      rollouts,
    }))
  }

  return (
    <div className="stack-xl">
      <div>
        <div className="text-small text-muted mb-1">
          Super Admin <span className="text-pale dot-separator">/</span>{' '}
          <span className="medium text-title">Settings</span>
        </div>
        <h1 className="page-title">Platform Settings</h1>
        <p className="text-body text-muted mt-0-5">
        </p>
      </div>

      <div className="stack-lg">
          <div className="grid-1 gap-5 align-top platform-settings-global-saa-defaults-grid">
            {/* Global SaaS Defaults */}
            <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
              <h2 className="text-large bold text-strong-2">Global SaaS Defaults</h2>

            <div className="stack-md">
              <div>
                <label className="text-small block text-semibold mb-1-5-body">
                  <span className="required-mark mr-1">*</span>Platform Brand Name
                </label>
                <Input
                  bare
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="full-width"
                />
              </div>

              <div className="grid-1 gap-4 form-grid-wide">
                <div>
                  <label className="text-small block text-semibold mb-1-5-body">
                    Default Currency
                  </label>
                  <Select
                    bare
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="full-width"
                  >
                    <option>INR (₹) — India-First</option>
                    <option>USD ($) — Global</option>
                    <option>AED (د.إ) — UAE</option>
                  </Select>
                </div>
                <div>
                  <label className="text-small block text-semibold mb-1-5-body">
                    Default Timezone
                  </label>
                  <Select
                    bare
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="full-width"
                  >
                    <option>Asia/Kolkata (IST)</option>
                    <option>UTC</option>
                    <option>Asia/Dubai (GST)</option>
                  </Select>
                </div>
              </div>

              <div>
                <label className="text-small block text-semibold mb-1-5-body">
                  Free Trial Duration (Days)
                </label>
                <Input
                  bare
                  type="number"
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="full-width"
                />
              </div>

              <div className="stack-xs pad-top">
                <div className="text-small text-semibold text-body-2">
                  Allow Self-Serve Business Onboarding
                </div>
                <Toggle checked={allowSelfServe} onChange={setAllowSelfServe} />
              </div>

              <div className="row between pt-3-border-top-light">
                <div>
                  <div className="text-small text-semibold-title">Internal Support Team</div>
                  <div className="text-11px text-muted">Manage ASKEVA internal platform-support employees</div>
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
            <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
              <div>
                <h2 className="text-large bold text-strong-2">Controlled Feature Rollouts</h2>
                <p className="text-small text-muted mt-0-5">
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
                  <div key={item.key} className="row between gap-4 platform-settings-label-bar">
                    <div>
                      <div className="text-small text-semibold-title">{item.label}</div>
                      <div className="text-11px text-muted mt-0-5">{item.desc}</div>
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

          <div className="row gap-3 wrap">
            <Button
              onClick={handleSave}
              variant="primary"
              size="sm"
              leftIcon={<Save className="icon-md" />}
            >
              Save Platform Settings
            </Button>
          </div>
      </div>
    </div>
  )
}
