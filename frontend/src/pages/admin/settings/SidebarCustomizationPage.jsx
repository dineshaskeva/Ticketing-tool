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
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Sidebar Customization</span>
            </div>
            <h1 className="page-title">
              Sidebar Customization
            </h1>
            <p className="page-subtitle">
              Configure sidebar layout style, width, visibility toggles, spacing, and icon colors
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Sidebar
            </Button>
          </div>
        </div>
      )}

      <div className="wide-grid-top">
        <div className="sidebar-customization-sidebar-style-stack">
          <div className="card">
            <h2 className="card-title-row">
              <LayoutList className="icon-md-primary" /> Sidebar Style
            </h2>
            <div className="form-grid">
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
                    'sidebar-customization-form-button',
                    form.style === st.id
                      ? 'sidebar-customization-form-button-style'
                      : 'edge-hover'
                  )}
                >
                  <div className="sidebar-customization-name-text">{st.name}</div>
                  <div className="text-tiny-muted-spaced">{st.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Layout &amp; Visibility</h2>
            <div className="form-grid-wide">
              <div>
                <label className="field-label-tight">
                  Sidebar Width ({form.width}px)
                </label>
                <input
                  type="range"
                  min={220}
                  max={300}
                  step={4}
                  value={form.width}
                  onChange={(e) => setForm({ ...form, width: Number(e.target.value) })}
                  className="sidebar-customization-form-input"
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

            <div className="sidebar-customization-show-logo-grid">
              <div className="setting-row">
                <span className="text-small-semibold-body">Show Logo</span>
                <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
              </div>
              <div className="setting-row">
                <span className="text-small-semibold-body">Business Name</span>
                <Toggle checked={form.showBusinessName} onChange={(v) => setForm({ ...form, showBusinessName: v })} />
              </div>
              <div className="setting-row">
                <span className="text-small-semibold-body">Show Tagline</span>
                <Toggle checked={form.showTagline} onChange={(v) => setForm({ ...form, showTagline: v })} />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="side-card">
          <div className="caps-label-bold">Live Sidebar Preview</div>
          <div className="sidebar-customization-show-logo-box">
            <div
              className="sidebar-customization-show-logo-column"
              style={{
                width: form.defaultState === 'collapsed' ? 68 : Math.min(220, form.width),
                backgroundColor: activeStyleMeta.bg,
                color: form.textColor,
              }}
            >
              <div className="sidebar-customization-show-logo-row">
                {form.showLogo && (
                  <div className="sidebar-customization-ae-icon-box">
                    AE
                  </div>
                )}
                {form.defaultState !== 'collapsed' && (
                  <div className="can-shrink">
                    {form.showBusinessName && <div className="sidebar-customization-ask-eva-text">ASK EVA</div>}
                    {form.showTagline && <div className="sidebar-customization-ticketing-cloud-text">Ticketing Cloud</div>}
                  </div>
                )}
              </div>
              <div className={cn('sidebar-customization-column', form.itemSpacing === 'compact' ? 'sidebar-customization-column-compact' : form.itemSpacing === 'spacious' ? 'sidebar-customization-column-spacious' : 'sidebar-customization-column-not-spacious')}>
                {['Dashboard', 'Tickets', 'Customers', 'Settings'].map((label, idx) => (
                  <div
                    key={label}
                    className={cn(
                      'sidebar-customization-text',
                      idx === 0 && form.activeAppearance === 'pill' && 'sidebar-customization-text-pill',
                      idx === 0 && form.activeAppearance === 'left-bar' && 'sidebar-customization-text-left-bar',
                      idx === 0 && form.activeAppearance === 'soft' && 'sidebar-customization-text-soft'
                    )}
                  >
                    {form.defaultState === 'collapsed' ? label.slice(0, 1) : label}
                  </div>
                ))}
              </div>
            </div>
            <div className="sidebar-customization-main-workspace-content-row">
              Main Workspace Content
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
