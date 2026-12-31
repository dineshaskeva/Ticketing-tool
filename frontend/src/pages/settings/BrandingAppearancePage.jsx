import { useState } from 'react'
import { Check, Palette, RotateCcw, Save, Upload } from 'lucide-react'
import { Button, Input } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  resetTenantSettingsGroup,
  selectTicketSettings,
  updateTenantSettingsGroup,
} from '@/redux/slices/financeSlice'
import { cn } from '@/utils/helpers/cn'
import { getColorPresets } from '@/utils/entities/settingsUtils'

const COLOR_PRESETS = getColorPresets()

export default function BrandingAppearancePage({ embedded = false }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const saved = selectTicketSettings(store.getState(), companyId).brandingSettings || {}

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
    dispatch(updateTenantSettingsGroup(companyId || 'comp-nexora', 'brandingSettings', form, 'Branding & Appearance saved'))
  }

  const handleReset = () => {
    dispatch(resetTenantSettingsGroup(companyId, 'brandingSettings', 'Branding reset to defaults'))
    const fresh = selectTicketSettings(store.getState(), companyId).brandingSettings || {}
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
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="stack-column-gap-4 between page-header">
          <div>
            <div className="text-small text-muted mb-1">
              Company Settings <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">Branding &amp; Appearance</span>
            </div>
            <h1 className="page-title">
              Branding &amp; Appearance
            </h1>
            <p className="text-body text-muted mt-0-5">
              Customize workspace colors, presets, logo, display name, and sidebar tagline
            </p>
          </div>

          <div className="row gap-2-5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Branding
            </Button>
          </div>
        </div>
      )}

      <div className="grid-1 align-top gap-6 wide-grid-top">
        {/* Controls */}
        <div className="stack-lg branding-appearance-identity-logo-stack">
          <div className="card">
            <h2 className="row text-body gap-2-bold-strong">
              <Palette className="icon-md text-primary" /> Identity &amp; Logo
            </h2>
            <div className="grid-1 gap-4 form-grid-wide">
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
            <div className="row gap-3 pad-top">
              <label className="inline-row text-small rounded-2-border gap-1-5 text-semibold branding-appearance-upload-workspace-logo-field-label">
                <Upload className="icon-sm" /> Upload Workspace Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="is-hidden" />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: '' })}
                  className="text-small text-semibold hover-underline clickable text-danger-600"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="text-body bold text-strong-2">Quick Color Presets</h2>
            <div className="half-grid branding-appearance-grid">
              {COLOR_PRESETS.map((preset) => {
                const active = form.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      'stack-xs smooth-all-p-3-outlined-rounded-3',
                      active ? 'border-secondary branding-appearance-apply-preset-button-active' : 'edge-hover'
                    )}
                  >
                    <div className="row between">
                      <div className="row gap-1-5">
                        <span className="icon-md rounded-full border" style={{ backgroundColor: preset.sidebarBgColor }} />
                        <span className="icon-md rounded-full border" style={{ backgroundColor: preset.primaryColor }} />
                      </div>
                      {active && <Check className="icon-md text-primary" />}
                    </div>
                    <div className="text-small text-semibold-title">{preset.name}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="text-body bold text-strong-2">Custom Color Pickers</h2>
            <div className="grid-1 gap-4 form-grid-wide">
              {[
                { key: 'primaryColor', label: 'Primary Accent Color' },
                { key: 'sidebarBgColor', label: 'Sidebar Background' },
                { key: 'sidebarTextColor', label: 'Sidebar Text Color' },
                { key: 'sidebarActiveColor', label: 'Sidebar Active Menu' },
              ].map((field) => (
                <div key={field.key} className="field-stack">
                  <label className="text-small block text-semibold text-body-2">{field.label}</label>
                  <div className="row gap-2">
                    <input
                      type="color"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="rounded-2-border clickable bg-surface w-10 p-0-5 branding-appearance-form-input"
                    />
                    <input
                      type="text"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="input input-sm fill-space code-text"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="stack-sm p-5-bg-surface-shadow rounded-4-border-80 side-card">
          <div className="text-small text-muted bold caps">Live Workspace Preview</div>
          <div className="rounded-3-border overflow-hidden flex branding-appearance-crm-display-name-row">
            <div className="flex-gap-2 keep-size p-3 column branding-appearance-crm-display-name-column" style={{ backgroundColor: form.sidebarBgColor, color: form.sidebarTextColor }}>
              <div className="row gap-2 pb-3 branding-appearance-crm-display-name-row-2">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="bg-surface rounded-2 icon-2xl p-0-5 fit-contain" />
                ) : (
                  <div className="row text-10px bold rounded-2 justify-center branding-appearance-icon-box">
                    {form.crmDisplayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="can-shrink">
                  <div className="text-small ellipsis bold">{form.crmDisplayName}</div>
                  <div className="ellipsis text-10px branding-appearance-sidebar-tagline-text">{form.sidebarTagline}</div>
                </div>
              </div>
              <div className="text-small text-semibold rounded-2 p-1-5x2-5" style={{ backgroundColor: form.sidebarActiveColor }}>
                Dashboard
              </div>
              <div className="text-small rounded-2 p-1-5x2-5 branding-appearance-tickets-text">Tickets</div>
              <div className="text-small rounded-2 p-1-5x2-5 branding-appearance-tickets-text">Customers</div>
              <div className="text-small rounded-2 p-1-5x2-5 branding-appearance-tickets-text">Settings</div>
            </div>
            <div className="stack-sm p-4-bg-surface-muted fill-space">
              <div className="row between">
                <div className="text-body bold text-strong-2">Tickets Overview</div>
                <span className="text-small text-semibold rounded-2 on-primary p-1x3" style={{ backgroundColor: form.primaryColor }}>
                  + Create Ticket
                </span>
              </div>
              <div className="half-grid-tight">
                <div className="rounded-2-border p-3-bg-surface">
                  <div className="text-10px-muted">Open Tickets</div>
                  <div className="text-large bold text-strong-2">12</div>
                </div>
                <div className="rounded-2-border p-3-bg-surface">
                  <div className="text-10px-muted">SLA Met</div>
                  <div className="text-large bold" style={{ color: form.primaryColor }}>96%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
