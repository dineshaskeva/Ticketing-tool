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
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Branding &amp; Appearance</span>
            </div>
            <h1 className="page-title">
              Branding &amp; Appearance
            </h1>
            <p className="page-subtitle">
              Customize workspace colors, presets, logo, display name, and sidebar tagline
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Branding
            </Button>
          </div>
        </div>
      )}

      <div className="wide-grid-top">
        {/* Controls */}
        <div className="branding-appearance-identity-logo-stack">
          <div className="card">
            <h2 className="card-title-row">
              <Palette className="icon-md-primary" /> Identity &amp; Logo
            </h2>
            <div className="form-grid-wide">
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
            <div className="branding-appearance-logo-url-row">
              <label className="branding-appearance-upload-workspace-logo-field-label">
                <Upload className="icon-sm" /> Upload Workspace Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="is-hidden" />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoUrl: '' })}
                  className="branding-appearance-form-button"
                >
                  Remove Logo
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Quick Color Presets</h2>
            <div className="branding-appearance-grid">
              {COLOR_PRESETS.map((preset) => {
                const active = form.presetId === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      'branding-appearance-apply-preset-button',
                      active ? 'branding-appearance-apply-preset-button-active' : 'edge-hover'
                    )}
                  >
                    <div className="bar">
                      <div className="row-sm">
                        <span className="branding-appearance-label" style={{ backgroundColor: preset.sidebarBgColor }} />
                        <span className="branding-appearance-label" style={{ backgroundColor: preset.primaryColor }} />
                      </div>
                      {active && <Check className="icon-md-primary" />}
                    </div>
                    <div className="text-small-semibold-title">{preset.name}</div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Custom Color Pickers</h2>
            <div className="form-grid-wide">
              {[
                { key: 'primaryColor', label: 'Primary Accent Color' },
                { key: 'sidebarBgColor', label: 'Sidebar Background' },
                { key: 'sidebarTextColor', label: 'Sidebar Text Color' },
                { key: 'sidebarActiveColor', label: 'Sidebar Active Menu' },
              ].map((field) => (
                <div key={field.key} className="field-stack">
                  <label className="field-label-flat">{field.label}</label>
                  <div className="row">
                    <input
                      type="color"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="branding-appearance-form-input"
                    />
                    <input
                      type="text"
                      value={form[field.key]}
                      onChange={(e) => setForm({ ...form, presetId: 'custom', [field.key]: e.target.value })}
                      className="branding-appearance-form-input-2"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="side-card">
          <div className="caps-label-bold">Live Workspace Preview</div>
          <div className="branding-appearance-crm-display-name-row">
            <div className="branding-appearance-crm-display-name-column" style={{ backgroundColor: form.sidebarBgColor, color: form.sidebarTextColor }}>
              <div className="branding-appearance-crm-display-name-row-2">
                {form.logoUrl ? (
                  <img src={form.logoUrl} alt="Logo" className="branding-appearance-image" />
                ) : (
                  <div className="branding-appearance-icon-box">
                    {form.crmDisplayName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="can-shrink">
                  <div className="branding-appearance-crm-display-name-text">{form.crmDisplayName}</div>
                  <div className="branding-appearance-sidebar-tagline-text">{form.sidebarTagline}</div>
                </div>
              </div>
              <div className="branding-appearance-dashboard-text" style={{ backgroundColor: form.sidebarActiveColor }}>
                Dashboard
              </div>
              <div className="branding-appearance-tickets-text">Tickets</div>
              <div className="branding-appearance-tickets-text">Customers</div>
              <div className="branding-appearance-tickets-text">Settings</div>
            </div>
            <div className="branding-appearance-tickets-overview-stack">
              <div className="bar">
                <div className="card-title">Tickets Overview</div>
                <span className="branding-appearance-create-ticket-label" style={{ backgroundColor: form.primaryColor }}>
                  + Create Ticket
                </span>
              </div>
              <div className="half-grid-tight">
                <div className="branding-appearance-open-tickets-card">
                  <div className="branding-appearance-open-tickets-text">Open Tickets</div>
                  <div className="section-title">12</div>
                </div>
                <div className="branding-appearance-open-tickets-card">
                  <div className="branding-appearance-open-tickets-text">SLA Met</div>
                  <div className="branding-appearance-text" style={{ color: form.primaryColor }}>96%</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
