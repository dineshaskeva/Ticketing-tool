import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Plus, RotateCcw, Save, Trash2, Users } from 'lucide-react'
import { Button, ConfirmDialog, Toggle } from '@/components/ui'
import { cleanDemoBusinessData } from '@/services/demoCleanupService'
import { usePlatformStore } from '@/store/platformStore'

const ROLLOUT_ITEMS = [
  { key: 'whatsappTicketIntake', label: 'WhatsApp-First Ticket Intake' },
  { key: 'autoRoundRobin', label: 'Auto-Assign L1/L2 Round Robin' },
  { key: 'slaRiskEscalations', label: 'SLA Risk Escalation Alerts' },
  { key: 'autoCloseReminder24h', label: 'Customer Auto-Close Reminder (24h)' },
  { key: 'aiSupportAssistant', label: 'AI Support Assistant (Beta)' },
]

export default function PlatformSettingsPage() {
  const navigate = useNavigate()
  const settings = usePlatformStore((s) => s.settings)
  const industries = usePlatformStore((s) => s.industries)
  const updateSettings = usePlatformStore((s) => s.updateSettings)
  const addIndustry = usePlatformStore((s) => s.addIndustry)
  const removeIndustry = usePlatformStore((s) => s.removeIndustry)

  const [tab, setTab] = useState('defaults')
  const [brandName, setBrandName] = useState(settings.brandName)
  const [currency, setCurrency] = useState(settings.currency)
  const [timezone, setTimezone] = useState(settings.timezone)
  const [trialDays, setTrialDays] = useState(String(settings.trialDays))
  const [allowSelfServe, setAllowSelfServe] = useState(settings.allowSelfServe)
  const [rollouts, setRollouts] = useState(settings.rollouts)
  const [newIndustry, setNewIndustry] = useState('')
  const [cleanConfirmOpen, setCleanConfirmOpen] = useState(false)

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

  const handleAddIndustry = (e) => {
    e.preventDefault()
    if (!newIndustry.trim()) return
    addIndustry(newIndustry)
    setNewIndustry('')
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
          Global defaults, dynamic departments, and feature flags
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('defaults')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === 'defaults'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Defaults &amp; Rollouts
        </button>
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === 'catalog'
              ? 'border-brand-600 text-brand-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Industry Catalog ({industries.length})
        </button>
      </div>

      {tab === 'defaults' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Global SaaS Defaults */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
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
              </div>
            </div>

            {/* Controlled Feature Rollouts */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
              <h2 className="text-base font-bold text-slate-900">Controlled Feature Rollouts</h2>

              <div className="space-y-4">
                {ROLLOUT_ITEMS.map((item) => (
                  <div key={item.key} className="space-y-1.5">
                    <div className="text-xs font-semibold text-slate-700">{item.label}</div>
                    <Toggle
                      checked={Boolean(rollouts[item.key])}
                      onChange={(val) =>
                        setRollouts((prev) => ({ ...prev, [item.key]: val }))
                      }
                    />
                  </div>
                ))}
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

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Platform Settings
            </button>
            <Button
              variant="secondary"
              leftIcon={<RotateCcw className="w-4 h-4" />}
              onClick={() => setCleanConfirmOpen(true)}
            >
              Clean Demo Data (Fresh Start)
            </Button>
          </div>
          <ConfirmDialog
            open={cleanConfirmOpen}
            onClose={() => setCleanConfirmOpen(false)}
            onConfirm={() => {
              cleanDemoBusinessData()
              setCleanConfirmOpen(false)
            }}
            variant="danger"
            title="Clean Demo Business Data?"
            description="Clears all demo tenants, Business Owners, team members, customers, tickets, leads, approvals, invoices, notifications, and audit logs. Preserves Super Admin login, subscription plans, and platform settings."
            confirmLabel="Clean Demo Data"
          />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5 max-w-2xl">
          <h2 className="text-base font-bold text-slate-900">Business Industry Catalog</h2>
          <form onSubmit={handleAddIndustry} className="flex gap-2.5">
            <input
              type="text"
              value={newIndustry}
              onChange={(e) => setNewIndustry(e.target.value)}
              placeholder="Add industry (e.g., EdTech, Logistics)..."
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </form>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
            {industries.map((ind) => (
              <div
                key={ind}
                className="px-4 py-3 flex items-center justify-between text-sm text-slate-800 bg-white"
              >
                <span className="font-medium">{ind}</span>
                <button
                  type="button"
                  onClick={() => removeIndustry(ind)}
                  aria-label={`Remove ${ind}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
