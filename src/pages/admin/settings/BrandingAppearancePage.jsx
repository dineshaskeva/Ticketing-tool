import { useState } from 'react'
import { Check, Palette, RotateCcw, Save, Upload } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { cn } from '@/utils/helpers/cn'

const COLOR_PRESETS = [
  {
    id: 'emerald',
    name: 'Emerald Green',
    primaryColor: '#16A34A',
    sidebarBgColor: '#15803D',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#22C55E',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'ocean',
    name: 'Ocean Blue',
    primaryColor: '#0284C7',
    sidebarBgColor: '#0369A1',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#0EA5E9',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'purple',
    name: 'Royal Purple',
    primaryColor: '#7C3AED',
    sidebarBgColor: '#5B21B6',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#8B5CF6',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'sunset',
    name: 'Sunset Orange',
    primaryColor: '#EA580C',
    sidebarBgColor: '#C2410C',
    sidebarTextColor: '#FFFFFF',
    sidebarActiveColor: '#F97316',
    sidebarHoverColor: 'rgba(255,255,255,0.12)',
  },
  {
    id: 'slate',
    name: 'Slate Dark',
    primaryColor: '#10B981',
    sidebarBgColor: '#0F172A',
    sidebarTextColor: '#E2E8F0',
    sidebarActiveColor: '#1E293B',
    sidebarHoverColor: 'rgba(255,255,255,0.08)',
  },
  {
    id: 'light',
    name: 'Classic Light',
    primaryColor: '#16A34A',
    sidebarBgColor: '#FFFFFF',
    sidebarTextColor: '#1E293B',
    sidebarActiveColor: '#DCFCE7',
    sidebarHoverColor: '#F1F5F9',
  },
]

export default function BrandingAppearancePage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)

  const saved = getTicketSettings(companyId).brandingSettings || {}

  const [form, setForm] = useState({
    logoUrl: saved.logoUrl || '',
    crmDisplayName: saved.crmDisplayName || 'ASK EVA',
    sidebarTagline: saved.sidebarTagline || 'Ticketing Cloud',
    presetId: saved.presetId || 'emerald',
    primaryColor: saved.primaryColor || '#16A34A',
    sidebarBgColor: saved.sidebarBgColor || '#15803D',
    sidebarTextColor: saved.sidebarTextColor || '#FFFFFF',
    sidebarActiveColor: saved.sidebarActiveColor || '#22C55E',
    sidebarHoverColor: saved.sidebarHoverColor || 'rgba(255,255,255,0.12)',
  })

  const applyPreset = (preset) => {
    setForm((prev) => ({
      ...prev,
      presetId: preset.id,
      primaryColor: preset.primaryColor,
      sidebarBgColor: preset.sidebarBgColor,
      sidebarTextColor: preset.sidebarTextColor,
      sidebarActiveColor: preset.sidebarActiveColor,
      sidebarHoverColor: preset.sidebarHoverColor,
    }))
  }

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    updateTenantSettingsGroup(companyId || 'comp-nexora', 'brandingSettings', form, 'Branding & Appearance saved')
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'brandingSettings', 'Branding reset to defaults')
    const fresh = getTicketSettings(companyId).brandingSettings || {}
    setForm({
      logoUrl: fresh.logoUrl || '',
      crmDisplayName: fresh.crmDisplayName || 'ASK EVA',
      sidebarTagline: fresh.sidebarTagline || 'Ticketing Cloud',
      presetId: fresh.presetId || 'emerald',
      primaryColor: fresh.primaryColor || '#16A34A',
      sidebarBgColor: fresh.sidebarBgColor || '#15803D',
      sidebarTextColor: fresh.sidebarTextColor || '#FFFFFF',
      sidebarActiveColor: fresh.sidebarActiveColor || '#22C55E',
      sidebarHoverColor: fresh.sidebarHoverColor || 'rgba(255,255,255,0.12)',
    })
  }

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Branding &amp; Appearance</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Branding &amp; Appearance
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Customize workspace colors, presets, logo, display name, and sidebar tagline
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave}>
              Save Branding
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-brand-600" /> Identity &amp; Logo
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="CRM Display Name"
                value={form.crmDisplayName}
                onChange={(e) => setForm({ ...form, crmDisplayName: e.target.value })}
                required
              />
              <Input
                label="Sidebar Tagline"
                value={form.sidebarTagline}
                onChange={(e) => setForm({ ...form, sidebarTagline: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-3 pt-1">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload Workspace Logo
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
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Quick Color Presets</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {COLOR_PRESETS.map((preset) => {
                const active = form.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      'p-3 rounded-xl border text-left transition-all cursor-pointer space-y-2',
                      active ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/30' : 'border-slate-200 hover:border-slate-300'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: preset.sidebarBgColor }} />
                        <span className="w-4 h-4 rounded-full border border-slate-200" style={{ backgroundColor: preset.primaryColor }} />
                      </div>
                      {active && <Check className="w-4 h-4 text-brand-600" />}
                    </div>
                    <div className="text-xs font-semibold text-slate-800">{preset.name}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Custom Color Pickers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'primaryColor', label: 'Primary Accent Color' },
                { key: 'sidebarBgColor', label: 'Sidebar Background' },
                { key: 'sidebarTextColor', label: 'Sidebar Text Color' },
                { key: 'sidebarActiveColor', label: 'Sidebar Active Menu' },
              ].map((field) => (
                <div key={field.key} className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">{field.label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="w-10 h-9 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white"
                    />
                    <input
                      type="text"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="flex-1 h-9 px-3 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Workspace Preview</div>
          <div className="rounded-xl border border-slate-200 overflow-hidden flex h-[340px]">
            <div className="w-48 p-3 flex flex-col gap-2 shrink-0" style={{ backgroundColor: form.sidebarBgColor, color: form.sidebarTextColor }}>
              <div className="flex items-center gap-2 pb-3 border-b border-white/15">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="w-7 h-7 rounded-lg object-contain bg-white p-0.5" />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center text-[10px] font-bold">
                    {form.crmDisplayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{form.crmDisplayName}</div>
                  <div className="text-[10px] opacity-80 truncate">{form.sidebarTagline}</div>
                </div>
              </div>
              <div className="px-2.5 py-1.5 rounded-lg text-xs font-semibold" style={{ backgroundColor: form.sidebarActiveColor }}>
                Dashboard
              </div>
              <div className="px-2.5 py-1.5 rounded-lg text-xs opacity-85">Tickets</div>
              <div className="px-2.5 py-1.5 rounded-lg text-xs opacity-85">Customers</div>
              <div className="px-2.5 py-1.5 rounded-lg text-xs opacity-85">Settings</div>
            </div>
            <div className="flex-1 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-900">Tickets Overview</div>
                <span className="px-3 py-1 rounded-lg text-xs font-semibold text-white" style={{ backgroundColor: form.primaryColor }}>
                  + Create Ticket
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">Open Tickets</div>
                  <div className="text-base font-bold text-slate-900">12</div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-[10px] text-slate-500">SLA Met</div>
                  <div className="text-base font-bold" style={{ color: form.primaryColor }}>96%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
