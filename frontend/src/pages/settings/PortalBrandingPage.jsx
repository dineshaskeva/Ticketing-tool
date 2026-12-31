import { useState } from 'react'
import { ColorPicker } from 'antd'
import { Globe, RotateCcw, Save, ShieldAlert, Upload } from 'lucide-react'
import { Button, FilePicker, Form, Input, Textarea, Toggle } from '@/components/elements'
import { hasFeatureEntitlement } from '@/services/entitlementService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  resetTenantSettingsGroup,
  selectTicketSettings,
  updateTenantSettingsGroup,
} from '@/redux/slices/financeSlice'

export default function PortalBrandingPage({ embedded = false }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId
  const tenants = useSelector((s) => s.platform.tenants)

  const tenant = tenants.find((t) => t.id === companyId)
  const platform = useSelector((s) => s.platform)
  const portalEntitled = hasFeatureEntitlement(platform, companyId, 'Customer Portal')
  const saved = selectTicketSettings(store.getState(), companyId).portalBranding || {}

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
    dispatch(updateTenantSettingsGroup(companyId || 'comp-nexora', 'portalBranding', form, 'Customer Portal Branding saved'))
  }

  const handleReset = () => {
    dispatch(resetTenantSettingsGroup(companyId, 'portalBranding', 'Portal branding reset'))
    const fresh = selectTicketSettings(store.getState(), companyId).portalBranding || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <Form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="stack-column-gap-4 between page-header">
          <div>
            <div className="text-small text-muted mb-1">
              Company Settings <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">Customer Portal Branding</span>
            </div>
            <h1 className="page-title">
              Customer Portal Branding
            </h1>
            <p className="text-body text-muted mt-0-5">
              Customize your tenant&apos;s public &amp; customer support portal appearance and contact info
            </p>
          </div>

          <div className="row gap-2-5">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<RotateCcw className="icon-md" />}
              onClick={handleReset}
              disabled={!portalEntitled}
            >
              Reset
            </Button>
            <Button
              type="button"
              leftIcon={<Save className="icon-md" />}
              onClick={handleSave}
              disabled={!portalEntitled}
            >
              Save Portal Branding
            </Button>
          </div>
        </div>
      )}

      {!portalEntitled && (
        <div className="row text-small gap-3 p-4 rounded-3 portal-branding-customer-portal-branding-panel">
          <ShieldAlert className="icon-lg no-shrink-warning-600" />
          <span>Customer Portal Branding requires an active subscription with Customer Portal entitlement.</span>
        </div>
      )}

      <div className="grid-1 align-top gap-6 wide-grid-top">
        <div className="stack-md rounded-4-border-80 p-6-bg-surface-shadow main-card">
          <h2 className="row text-body gap-2-bold-strong">
            <Globe className="icon-md text-primary" /> Portal Configuration
          </h2>

          <div className="row gap-3">
            <FilePicker
              size="sm"
              leftIcon={<Upload className="icon-sm" />}
              accept="image/*"
              onChange={handleLogoUpload}
            >
              Upload Portal Logo
            </FilePicker>
            {form.logoUrl && (
              <Button
                variant="plain"
                onClick={() => setForm({ ...form, logoUrl: '' })}
                className="text-small text-semibold hover-underline clickable text-danger-600"
              >
                Remove Logo
              </Button>
            )}
          </div>

          <div className="grid-1 gap-4 form-grid-wide">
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

          <div className="grid-1 gap-4 three-column-grid">
            {[
              { key: 'primaryColor', label: 'Primary Color' },
              { key: 'headerColor', label: 'Header Color' },
              { key: 'backgroundColor', label: 'Background Color' },
            ].map((c) => (
              <div key={c.key} className="field-stack">
                <label className="text-small block text-semibold text-body-2">{c.label}</label>
                <div className="row gap-2">
                  <ColorPicker
                      value={form[c.key]}
                      disabledAlpha
                      onChange={(picked) => setForm({ ...form, [c.key]: picked.toHexString() })}
                    />
                  <Input
                    bare
                    size="small"
                    value={form[c.key]}
                    onChange={(e) => setForm({ ...form, [c.key]: e.target.value })}
                    className="fill-space code-text"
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

          <div className="grid-1 gap-4 pad-top portal-branding-show-business-logo-grid">
            <div className="row rounded-3-border between p-3">
              <span className="text-small text-semibold text-body-2">Show Business Logo</span>
              <Toggle checked={form.showLogo} onChange={(v) => setForm({ ...form, showLogo: v })} />
            </div>
            <div className="row rounded-3-border between p-3">
              <span className="text-small text-semibold text-body-2">Show Contact Details</span>
              <Toggle checked={form.showContactDetails} onChange={(v) => setForm({ ...form, showContactDetails: v })} />
            </div>
          </div>
        </div>

        {/* Portal Live Preview */}
        <div className="stack-sm p-5-bg-surface-shadow rounded-4-border-80 side-card">
          <div className="text-small text-muted bold caps">Customer Portal Preview</div>
          <div className="rounded-3-border overflow-hidden" style={{ backgroundColor: form.backgroundColor }}>
            <div className="row border-bottom between data-cell-compact" style={{ backgroundColor: form.headerColor }}>
              <div className="row gap-2 can-shrink">
                {form.showLogo && (
                  form.logoUrl ? (
                    <img src={form.logoUrl} alt="Portal logo" className="rounded-2 icon-2xl fit-contain" />
                  ) : (
                    <div className="row text-10px bold keep-size rounded-2 portal-branding-icon-box" style={{ backgroundColor: form.primaryColor }}>
                      {form.displayName.slice(0, 2).toUpperCase()}
                    </div>
                  )
                )}
                <div className="can-shrink">
                  <div className="text-small ellipsis bold text-strong-2">{form.displayName}</div>
                  <div className="clip-muted text-10px">{form.tagline}</div>
                </div>
              </div>
              <span className="text-10px text-semibold keep-size rounded-2 p-1x2-5 portal-branding-raise-ticket-label" style={{ backgroundColor: form.primaryColor }}>
                + Raise Ticket
              </span>
            </div>
            <div className="stack-sm p-5">
              <div className="field-stack rounded-3-border p-4 bg-surface">
                <div className="text-body bold text-strong-2">{form.displayName}</div>
                <p className="text-small text-secondary">{form.welcomeMessage}</p>
              </div>
              {form.showContactDetails && (form.supportEmail || form.supportPhone) && (
                <div className="text-11px rounded-2-border text-secondary p-2x3 portal-branding-contact-panel">
                  Contact: {form.supportEmail} {form.supportPhone ? `· ${form.supportPhone}` : ''}
                </div>
              )}
              <div className="text-faint text-10px pt-2 text-center">{form.footerText}</div>
            </div>
          </div>
        </div>
      </div>
    </Form>
  )
}
