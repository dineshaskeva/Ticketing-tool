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
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Customer Portal Branding</span>
            </div>
            <h1 className="page-title">
              Customer Portal Branding
            </h1>
            <p className="page-subtitle">
              Customize your tenant&apos;s public &amp; customer support portal appearance and contact info
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset} disabled={!portalEntitled}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave} disabled={!portalEntitled}>
              Save Portal Branding
            </Button>
          </div>
        </div>
      )}

      {!portalEntitled && (
        <div className="portal-branding-customer-portal-branding-panel">
          <ShieldAlert className="portal-branding-shield-alert-icon" />
          <span>Customer Portal Branding requires an active subscription with Customer Portal entitlement.</span>
        </div>
      )}

      <div className="wide-grid-top">
        <div className="main-card">
          <h2 className="card-title-row">
            <Globe className="icon-md-primary" /> Portal Configuration
          </h2>

          <div className="row-lg">
            <label className="portal-branding-upload-portal-logo-field-label">
              <Upload className="icon-sm" /> Upload Portal Logo
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="is-hidden" />
            </label>
            {form.logoUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoUrl: '' })}
                className="portal-branding-form-button"
              >
                Remove Logo
              </button>
            )}
          </div>

          <div className="form-grid-wide">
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

          <div className="three-column-grid">
            {[
              { key: 'primaryColor', label: 'Primary Color' },
              { key: 'headerColor', label: 'Header Color' },
              { key: 'backgroundColor', label: 'Background Color' },
            ].map((c) => (
              <div key={c.key} className="field-stack">
                <label className="field-label-flat">{c.label}</label>
                <div className="row">
                  <input
                    type="color"
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                    className="portal-branding-form-input"
                  />
                  <input
                    type="text"
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                    className="portal-branding-form-input-2"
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

          <div className="portal-branding-show-business-logo-grid">
            <div className="setting-row">
              <span className="text-small-semibold-body">Show Business Logo</span>
              <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
            </div>
            <div className="setting-row">
              <span className="text-small-semibold-body">Show Contact Details</span>
              <Toggle checked={form.showContactDetails} onChange={(v) => setForm({ ...form, showContactDetails: v })} />
            </div>
          </div>
        </div>

        {/* Portal Live Preview */}
        <div className="side-card">
          <div className="caps-label-bold">Customer Portal Preview</div>
          <div className="framed-box" style={{ backgroundColor: form.backgroundColor }}>
            <div className="portal-branding-show-logo-bar" style={{ backgroundColor: form.headerColor }}>
              <div className="row-shrink">
                {form.showLogo && (
                  form.logoUrl ? (
                    <img src={form.logoUrl} alt="Portal logo" className="portal-branding-image" />
                  ) : (
                    <div className="portal-branding-icon-box" style={{ backgroundColor: form.primaryColor }}>
                      {form.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )
                )}
                <div className="can-shrink">
                  <div className="portal-branding-display-name-text">{form.displayName}</div>
                  <div className="portal-branding-tagline-text">{form.tagline}</div>
                </div>
              </div>
              <span className="portal-branding-raise-ticket-label" style={{ backgroundColor: form.primaryColor }}>
                + Raise Ticket
              </span>
            </div>
            <div className="portal-branding-display-name-stack">
              <div className="portal-branding-display-name-card">
                <div className="card-title">{form.displayName}</div>
                <p className="text-small-secondary">{form.welcomeMessage}</p>
              </div>
              {form.showContactDetails && (form.supportEmail || form.supportPhone) && (
                <div className="portal-branding-contact-panel">
                  Contact: {form.supportEmail} {form.supportPhone ? `· ${form.supportPhone}` : ''}
                </div>
              )}
              <div className="portal-branding-footer-text">{form.footerText}</div>
            </div>
          </div>
        </div>
      </div>
    </form>
  )
}
