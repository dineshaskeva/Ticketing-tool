import { useState } from 'react'
import { LayoutList, RotateCcw, Save } from 'lucide-react'
import { Button, Select, Toggle } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { cn } from '@/utils/helpers/cn'

const SIDEBAR_STYLES = [
  { id: 'dark', name: 'Dark Sidebar', bg: '#0F172A', text: '#F8FAFC', desc: 'High-contrast dark navigation rail' },
  { id: 'light', name: 'Light Sidebar', bg: '#FFFFFF', text: '#0F172A', desc: 'Clean white rail with subtle borders' },
  { id: 'compact', name: 'Compact Sidebar', bg: '#15803D', text: '#FFFFFF', desc: 'Dense spacing for power users' },
  { id: 'modern', name: 'Modern Sidebar', bg: '#166534', text: '#FFFFFF', desc: 'Rounded pill highlights & brand tint' },
]

export default function SidebarCustomizationPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)

  const saved = getTicketSettings(companyId).sidebarSettings || {}
  const [form, setForm] = useState({
    style: saved.style || 'dark',
    width: saved.width || 248,
    defaultState: saved.defaultState || 'expanded',
    showLogo: saved.showLogo !== false,
    showBusinessName: saved.showBusinessName !== false,
    showTagline: saved.showTagline !== false,
    itemSpacing: saved.itemSpacing || 'comfortable',
    activeAppearance: saved.activeAppearance || 'pill',
    textColor: saved.textColor || '#FFFFFF',
    iconColor: saved.iconColor || '#DCFCE7',
  })

  const handleSave = (e) => {
    e?.preventDefault?.()
    updateTenantSettingsGroup(companyId || 'comp-nexora', 'sidebarSettings', form, 'Sidebar customization saved')
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'sidebarSettings', 'Sidebar settings reset')
    const fresh = getTicketSettings(companyId).sidebarSettings || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  const activeStyleMeta = SIDEBAR_STYLES.find((s) => s.id === form.style) || SIDEBAR_STYLES[0]

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Sidebar Customization</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Sidebar Customization
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Configure sidebar layout style, width, visibility toggles, spacing, and icon colors
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave}>
              Save Sidebar
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <LayoutList className="w-4 h-4 text-brand-600" /> Sidebar Style
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SIDEBAR_STYLES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      style: st.id,
                      textColor: st.id === 'light' ? '#0F172A' : '#FFFFFF',
                    })
                  }
                  className={cn(
                    'p-3.5 rounded-xl border text-left cursor-pointer transition-all',
                    form.style === st.id
                      ? 'border-brand-500 ring-2 ring-brand-500/20 bg-brand-50/30'
                      : 'border-slate-200 hover:border-slate-300'
                  )}
                >
                  <div className="text-xs font-bold text-slate-900">{st.name}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{st.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Layout &amp; Visibility</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sidebar Width ({form.width}px)
                </label>
                <input
                  type="range"
                  min={220}
                  max={300}
                  step={4}
                  value={form.width}
                  onChange={(e) => setForm({ ...form, width: Number(e.target.value) })}
                  className="w-full accent-brand-600"
                />
              </div>
              <Select
                label="Default State"
                value={form.defaultState}
                onChange={(e) => setForm({ ...form, defaultState: e.target.value })}
                options={[
                  { value: 'expanded', label: 'Expanded' },
                  { value: 'collapsed', label: 'Collapsed (Icon Rail)' },
                ]}
              />
              <Select
                label="Menu Item Spacing"
                value={form.itemSpacing}
                onChange={(e) => setForm({ ...form, itemSpacing: e.target.value })}
                options={[
                  { value: 'compact', label: 'Compact' },
                  { value: 'comfortable', label: 'Comfortable' },
                  { value: 'spacious', label: 'Spacious' },
                ]}
              />
              <Select
                label="Active Menu Appearance"
                value={form.activeAppearance}
                onChange={(e) => setForm({ ...form, activeAppearance: e.target.value })}
                options={[
                  { value: 'pill', label: 'Rounded Pill' },
                  { value: 'left-bar', label: 'Left Accent Bar' },
                  { value: 'soft', label: 'Soft Highlight' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-700">Show Logo</span>
                <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-700">Business Name</span>
                <Toggle checked={form.showBusinessName} onChange={(v) => setForm({ ...form, showBusinessName: v })} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-700">Show Tagline</span>
                <Toggle checked={form.showTagline} onChange={(v) => setForm({ ...form, showTagline: v })} />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Live Sidebar Preview</div>
          <div className="rounded-xl border border-slate-200 overflow-hidden flex h-[320px] bg-slate-50">
            <div
              className="p-3 flex flex-col border-r border-slate-200 transition-all"
              style={{
                width: form.defaultState === 'collapsed' ? 68 : Math.min(220, form.width),
                backgroundColor: activeStyleMeta.bg,
                color: form.textColor,
              }}
            >
              <div className="flex items-center gap-2 pb-3 border-b border-current/15">
                {form.showLogo && (
                  <div className="w-7 h-7 rounded-lg bg-brand-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                    AE
                  </div>
                )}
                {form.defaultState !== 'collapsed' && (
                  <div className="min-w-0">
                    {form.showBusinessName && <div className="text-xs font-bold truncate">ASK EVA</div>}
                    {form.showTagline && <div className="text-[10px] opacity-75 truncate">Ticketing Cloud</div>}
                  </div>
                )}
              </div>
              <div className={cn('mt-3 flex flex-col', form.itemSpacing === 'compact' ? 'gap-0.5' : form.itemSpacing === 'spacious' ? 'gap-2.5' : 'gap-1.5')}>
                {['Dashboard', 'Tickets', 'Customers', 'Settings'].map((label, idx) => (
                  <div
                    key={label}
                    className={cn(
                      'px-2.5 py-1.5 text-xs font-medium truncate',
                      idx === 0 && form.activeAppearance === 'pill' && 'rounded-full bg-brand-500/25 font-semibold',
                      idx === 0 && form.activeAppearance === 'left-bar' && 'border-l-4 border-brand-400 bg-brand-500/15 font-semibold',
                      idx === 0 && form.activeAppearance === 'soft' && 'rounded-lg bg-brand-500/20 font-semibold'
                    )}
                  >
                    {form.defaultState === 'collapsed' ? label.slice(0, 1) : label}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 p-4 flex items-center justify-center text-xs text-slate-400">
              Main Workspace Content
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
