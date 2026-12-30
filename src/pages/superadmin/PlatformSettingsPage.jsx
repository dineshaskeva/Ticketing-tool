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
    <div className="space-y-6">
      <div>
        <div className="text-xs text-slate-500 mb-1">
          Super Admin <span className="mx-1.5 text-slate-300">/</span>{' '}
          <span className="text-slate-800 font-medium">Settings</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
        </p>
      </div>

      <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            {/* Global SaaS Defaults */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
              <h2 className="text-base font-bold text-slate-900">Global SaaS Defaults</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  <span className="text-rose-500 mr-1">*</span>Platform Brand Name
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Default Currency
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                  >
                    <option>INR (₹) — India-First</option>
                    <option>USD ($) — Global</option>
                    <option>AED (د.إ) — UAE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Default Timezone
                  </label>
                  <select
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900"
                  >
                    <option>Asia/Kolkata (IST)</option>
                    <option>UTC</option>
                    <option>Asia/Dubai (GST)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Free Trial Duration (Days)
                </label>
                <input
                  type="number"
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="pt-1 space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Allow Self-Serve Business Onboarding
                </div>
                <Toggle checked={allowSelfServe} onChange={setAllowSelfServe} />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-800">Internal Support Team</div>
                  <div className="text-[11px] text-slate-500">Manage ASKEVA internal platform-support employees</div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Users className="w-3.5 h-3.5" />}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => navigate('/superadmin/support-team')}
                >
                  Manage Team
                </Button>
              </div>
            </div>
            </div>

            {/* Controlled Feature Rollouts (Right Card) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900">Controlled Feature Rollouts</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enable or stage platform-wide capabilities across tenant workspaces
                </p>
              </div>
              <div className="divide-y divide-slate-100">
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
                  <div key={item.key} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-800">{item.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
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

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Platform Settings
            </button>
          </div>
      </div>
    </div>
  )
}
