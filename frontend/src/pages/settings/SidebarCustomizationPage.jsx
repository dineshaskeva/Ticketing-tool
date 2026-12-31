import { useState } from 'react'
import { LayoutList, RotateCcw, Save } from 'lucide-react'
import { Button, Select, Toggle } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  resetTenantSettingsGroup,
  selectTicketSettings,
  updateTenantSettingsGroup,
} from '@/redux/slices/financeSlice'
import { cn } from '@/utils/helpers/cn'
import { getSidebarStyles } from '@/utils/entities/settingsUtils'

const SIDEBAR_STYLES = getSidebarStyles()

export default function SidebarCustomizationPage({ embedded = false }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const saved = selectTicketSettings(store.getState(), companyId).sidebarSettings || {}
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
    dispatch(updateTenantSettingsGroup(companyId || 'comp-nexora', 'sidebarSettings', form, 'Sidebar customization saved'))
  }

  const handleReset = () => {
    dispatch(resetTenantSettingsGroup(companyId, 'sidebarSettings', 'Sidebar settings reset'))
    const fresh = selectTicketSettings(store.getState(), companyId).sidebarSettings || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  const activeStyleMeta = SIDEBAR_STYLES.find((s) => s.id === form.style) || SIDEBAR_STYLES[0]

  return (
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="stack-column-gap-4 between page-header">
          <div>
            <div className="text-small text-muted mb-1">
              Company Settings <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">Sidebar Customization</span>
            </div>
            <h1 className="page-title">
              Sidebar Customization
            </h1>
            <p className="text-body text-muted mt-0-5">
              Configure sidebar layout style, width, visibility toggles, spacing, and icon colors
            </p>
          </div>

          <div className="row gap-2-5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Sidebar
            </Button>
          </div>
        </div>
      )}

      <div className="grid-1 align-top gap-6 wide-grid-top">
        <div className="stack-lg sidebar-customization-sidebar-style-stack">
          <div className="card">
            <h2 className="row text-body gap-2-bold-strong">
              <LayoutList className="icon-md text-primary" /> Sidebar Style
            </h2>
            <div className="grid-1 gap-3 form-grid">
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
                    'smooth-all-p-3-5-outlined-rounded-3 clickable',
                    form.style === st.id
                      ? 'border-secondary sidebar-customization-form-button-style'
                      : 'edge-hover'
                  )}
                >
                  <div className="text-small bold text-strong-2">{st.name}</div>
                  <div className="text-11px text-muted mt-0-5">{st.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="text-body bold text-strong-2">Layout &amp; Visibility</h2>
            <div className="grid-1 gap-4 form-grid-wide">
              <div>
                <label className="text-small block text-semibold text-body-2 mb-1">
                  Sidebar Width ({form.width}px)
                </label>
                <input
                  type="range"
                  min={220}
                  max={300}
                  step={4}
                  value={form.width}
                  onChange={(e) => setForm({ ...form, width: Number(e.target.value) })}
                  className="full-width accent-color-var-primary"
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

            <div className="grid-1 gap-4 pt-2 sidebar-customization-show-logo-grid">
              <div className="row rounded-3-border between p-3">
                <span className="text-small text-semibold text-body-2">Show Logo</span>
                <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
              </div>
              <div className="row rounded-3-border between p-3">
                <span className="text-small text-semibold text-body-2">Business Name</span>
                <Toggle checked={form.showBusinessName} onChange={(v) => setForm({ ...form, showBusinessName: v })} />
              </div>
              <div className="row rounded-3-border between p-3">
                <span className="text-small text-semibold text-body-2">Show Tagline</span>
                <Toggle checked={form.showTagline} onChange={(v) => setForm({ ...form, showTagline: v })} />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="stack-sm p-5-bg-surface-shadow rounded-4-border-80 side-card">
          <div className="text-small text-muted bold caps">Live Sidebar Preview</div>
          <div className="rounded-3-border overflow-hidden bg-surface-muted flex sidebar-customization-show-logo-box">
            <div
              className="stack-column smooth-all p-3 sidebar-customization-show-logo-column"
              style={{
                width: form.defaultState === 'collapsed' ? 68 : Math.min(220, form.width),
                backgroundColor: activeStyleMeta.bg,
                color: form.textColor,
              }}
            >
              <div className="row gap-2 pb-3 sidebar-customization-show-logo-row">
                {form.showLogo && (
                  <div className="row text-10px bold keep-size fill-primary sidebar-customization-ae-icon-box">
                    AE
                  </div>
                )}
                {form.defaultState !== 'collapsed' && (
                  <div className="can-shrink">
                    {form.showBusinessName && <div className="text-small ellipsis bold">ASK EVA</div>}
                    {form.showTagline && <div className="ellipsis text-10px sidebar-customization-ticketing-cloud-text">Ticketing Cloud</div>}
                  </div>
                )}
              </div>
              <div className={cn('stack-column sidebar-customization-column', form.itemSpacing === 'compact' ? 'gap-0-5' : form.itemSpacing === 'spacious' ? 'gap-2-5' : 'gap-1-5')}>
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
            <div className="row text-small text-faint grow-p-4 justify-center">
              Main Workspace Content
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
