import { useState } from 'react'
import { Globe, RotateCcw, Save, ShieldAlert, Upload } from 'lucide-react'
import { Button, Input, Textarea, Toggle } from '@/components/ui'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { usePlatformStore } from '@/store/platformStore'

export default function PortalBrandingPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)
  const tenants = usePlatformStore((s) => s.tenants)

  const tenant = tenants.find((t) => t.id === companyId)
  const portalEntitled = hasFeatureEntitlement(companyId, 'Customer Portal')
  const saved = getTicketSettings(companyId).portalBranding || {}

  const [form, setForm] = useState({
    logoUrl: saved.logoUrl || '',
    displayName: saved.displayName || `${tenant?.name || 'AskEva'} Support Portal`,
    tagline: saved.tagline || 'Fast, transparent customer support',
    primaryColor: saved.primaryColor || '#16A34A',
    backgroundColor: saved.backgroundColor || '#F4F8F3',
    headerColor: saved.headerColor || '#FFFFFF',
    supportEmail: saved.supportEmail || tenant?.ownerEmail || '',
    supportPhone: saved.supportPhone || tenant?.phone || '',
    welcomeMessage:
      saved.welcomeMessage ||
      'Raise a ticket, track live SLA status, or chat with our support team.',
    footerText: saved.footerText || 'Powered by AskEva Ticketing Cloud',
    showLogo: saved.showLogo !== false,
    showContactDetails: saved.showContactDetails !== false,
  })

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    if (!portalEntitled) return
    updateTenantSettingsGroup(companyId || 'comp-nexora', 'portalBranding', form, 'Customer Portal Branding saved')
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'portalBranding', 'Portal branding reset')
    const fresh = getTicketSettings(companyId).portalBranding || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Customer Portal Branding</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Customer Portal Branding
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Customize your tenant&apos;s public &amp; customer support portal appearance and contact info
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset} disabled={!portalEntitled}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave} disabled={!portalEntitled}>
              Save Portal Branding
            </Button>
          </div>
        </div>
      )}

      {!portalEntitled && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs text-amber-800">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
          <span>Customer Portal Branding requires an active subscription with Customer Portal entitlement.</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-4 h-4 text-brand-600" /> Portal Configuration
          </h2>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Portal Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
            {form.logoUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoUrl: '' })}
                className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
              >
                Remove Logo
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Portal Display Name"
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              required
            />
            <Input
              label="Portal Tagline"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
            <Input
              label="Support Contact Email"
              type="email"
              value={form.supportEmail}
              onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
            />
            <Input
              label="Support Contact Phone"
              value={form.supportPhone}
              onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { key: 'primaryColor', label: 'Primary Color' },
              { key: 'headerColor', label: 'Header Color' },
              { key: 'backgroundColor', label: 'Background Color' },
            ].map((c) => (
              <div key={c.key} className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">{c.label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                    className="flex-1 h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-mono"
                  />
                </div>
              </div>
            ))}
          </div>

          <Textarea
            label="Welcome Message"
            rows={2}
            value={form.welcomeMessage}
            onChange={(e) => setForm({ ...form, welcomeMessage: e.target.value })}
          />

          <Input
            label="Portal Footer Text"
            value={form.footerText}
            onChange={(e) => setForm({ ...form, footerText: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-700">Show Business Logo</span>
              <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-700">Show Contact Details</span>
              <Toggle checked={form.showContactDetails} onChange={(v) => setForm({ ...form, showContactDetails: v })} />
            </div>
          </div>
        </div>

        {/* Portal Live Preview */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Customer Portal Preview</div>
          <div className="rounded-xl border border-slate-200 overflow-hidden" style={{ backgroundColor: form.backgroundColor }}>
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between" style={{ backgroundColor: form.headerColor }}>
              <div className="flex items-center gap-2 min-w-0">
                {form.showLogo && (
                  form.logoUrl ? (
                    <img src={form.logoUrl} alt="Portal logo" className="w-7 h-7 rounded-lg object-contain" />
                  ) : (
                    <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center text-[10px] font-bold shrink-0" style={{ backgroundColor: form.primaryColor }}>
                      {form.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{form.displayName}</div>
                  <div className="text-[10px] text-slate-500 truncate">{form.tagline}</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg text-[10px] font-semibold text-white shrink-0" style={{ backgroundColor: form.primaryColor }}>
                + Raise Ticket
              </span>
            </div>
            <div className="p-5 space-y-3">
              <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-1.5">
                <div className="text-sm font-bold text-slate-900">{form.displayName}</div>
                <p className="text-xs text-slate-600">{form.welcomeMessage}</p>
              </div>
              {form.showContactDetails && (form.supportEmail || form.supportPhone) && (
                <div className="text-[11px] text-slate-600 bg-white/80 rounded-lg px-3 py-2 border border-slate-200">
                  Contact: {form.supportEmail} {form.supportPhone ? `· ${form.supportPhone}` : ''}
                </div>
              )}
              <div className="text-center text-[10px] text-slate-400 pt-2">{form.footerText}</div>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
