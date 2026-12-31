import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  FileText,
  History,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { Badge, Button, Input, Select } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { formatDateTime } from '@/utils/helpers/formatters'

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ADDRESS_SUGGESTIONS = [
  {
    label: '100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
    address: '100 Feet Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
  },
  {
    label: 'Bandra Kurla Complex, Mumbai, Maharashtra 400051',
    address: 'G Block, Bandra Kurla Complex',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400051',
  },
  {
    label: 'Cyber City, DLF Phase 2, Gurugram, Haryana 122002',
    address: 'Building 10, DLF Cyber City',
    city: 'Gurugram',
    state: 'Haryana',
    postalCode: '122002',
  },
  {
    label: 'Tidel Park, Taramani, Chennai, Tamil Nadu 600113',
    address: '4 Rajiv Gandhi Salai, Taramani',
    city: 'Chennai',
    state: 'Tamil Nadu',
    postalCode: '600113',
  },
  {
    label: 'HITEC City, Madhapur, Hyderabad, Telangana 500081',
    address: 'Cyber Towers, HITEC City, Madhapur',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '500081',
  },
]

const GST_STATE_CODES = {
  '07': 'Delhi (07)',
  '27': 'Maharashtra (27)',
  '29': 'Karnataka (29)',
  '33': 'Tamil Nadu (33)',
  '36': 'Telangana (36)',
  '06': 'Haryana (06)',
}

const DRAFT_KEY = 'askeva-business-profile-draft'
const HISTORY_KEY = 'askeva-business-profile-history'

export default function BusinessProfileSettingsPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)
  const tenants = usePlatformStore((s) => s.tenants)
  const addToast = useToastStore((s) => s.addToast)
  const companyId = currentUser?.companyId || tenants[0]?.id || 'comp-abc'

  const tenant = tenants.find((t) => t.id === companyId)
  const saved = getTicketSettings(companyId).businessProfile || {}

  const initialForm = useMemo(() => {
    const base = {
      legalBusinessName: saved.legalBusinessName || tenant?.name || '',
      displayName: saved.displayName || tenant?.name || '',
      businessEmail: saved.businessEmail || tenant?.ownerEmail || '',
      contactPhone: saved.contactPhone || tenant?.phone || '',
      websiteUrl: saved.websiteUrl || '',
      businessAddress: saved.businessAddress || tenant?.location || '',
      country: saved.country || 'India',
      state: saved.state || '',
      city: saved.city || '',
      postalCode: saved.postalCode || '',
      logoUrl: saved.logoUrl || '',
      registrationType: saved.registrationType || 'Private Limited',
      gstStatus: saved.gstStatus || 'Registered',
      gstin: saved.gstin || tenant?.gstin || '',
      panNumber: saved.panNumber || '',
      billingAddress: saved.billingAddress || tenant?.location || '',
      stateCode: saved.stateCode || '',
      taxContactName: saved.taxContactName || tenant?.ownerName || '',
      taxContactEmail: saved.taxContactEmail || tenant?.ownerEmail || '',
      taxContactPhone: saved.taxContactPhone || tenant?.phone || '',
    }
    try {
      const draftRaw = localStorage.getItem(`${DRAFT_KEY}-${companyId}`)
      if (draftRaw) return { ...base, ...JSON.parse(draftRaw) }
    } catch {
      // ignore
    }
    return base
  }, [companyId])

  const [form, setForm] = useState(initialForm)
  const [savedSnapshot, setSavedSnapshot] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [addressQueryOpen, setAddressQueryOpen] = useState(false)
  const [logoMeta, setLogoMeta] = useState(null)
  const [logoError, setLogoError] = useState('')
  const [taxVerified, setTaxVerified] = useState(null)
  const [hasDraft, setHasDraft] = useState(() => {
    try {
      return Boolean(localStorage.getItem(`${DRAFT_KEY}-${companyId}`))
    } catch {
      return false
    }
  })
  const [changeHistory, setChangeHistory] = useState(() => {
    try {
      const raw = localStorage.getItem(`${HISTORY_KEY}-${companyId}`)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(savedSnapshot),
    [form, savedSnapshot]
  )

  // Unsaved-changes confirmation on page unload (Change 45)
  useEffect(() => {
    if (!isDirty) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  // Real-time GSTIN & PAN validation (Change 42)
  const gstinUpper = form.gstin.trim().toUpperCase()
  const panUpper = form.panNumber.trim().toUpperCase()
  const gstinValid = !gstinUpper || GSTIN_REGEX.test(gstinUpper)
  const panValid = !panUpper || PAN_REGEX.test(panUpper)

  const matchingAddresses = useMemo(() => {
    const q = (form.businessAddress || '').trim().toLowerCase()
    if (!q || q.length < 2) return ADDRESS_SUGGESTIONS
    return ADDRESS_SUGGESTIONS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.postalCode.includes(q)
    )
  }, [form.businessAddress])

  // Logo preview + dimension + file-size/type validation (Change 44)
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoError('')
    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      setLogoError('Unsupported file type. Upload PNG, JPG, WEBP, or SVG.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setLogoError('Logo exceeds 2 MB size limit.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      const img = new Image()
      img.onload = () => {
        if (img.width < 64 || img.height < 64) {
          setLogoError(`Image too small (${img.width}x${img.height}px). Minimum 64x64px required.`)
          return
        }
        if (img.width > 2048 || img.height > 2048) {
          setLogoError(`Image too large (${img.width}x${img.height}px). Maximum 2048x2048px allowed.`)
          return
        }
        setLogoMeta({ width: img.width, height: img.height, sizeKb: Math.round(file.size / 1024) })
        setForm((prev) => ({ ...prev, logoUrl: dataUrl }))
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  }

  const handleVerifyTaxDetails = () => {
    if (!gstinUpper && !panUpper) {
      setTaxVerified({ ok: false, message: 'Enter GSTIN or PAN number to verify.' })
      return
    }
    if (gstinUpper && !GSTIN_REGEX.test(gstinUpper)) {
      setTaxVerified({ ok: false, message: 'GSTIN format is invalid. Cannot verify.' })
      return
    }
    if (panUpper && !PAN_REGEX.test(panUpper)) {
      setTaxVerified({ ok: false, message: 'PAN format is invalid. Cannot verify.' })
      return
    }
    const statePrefix = gstinUpper.slice(0, 2)
    const detectedState = GST_STATE_CODES[statePrefix]
    if (detectedState && !form.stateCode) {
      setForm((prev) => ({ ...prev, stateCode: detectedState }))
    }
    setTaxVerified({
      ok: true,
      message: `Verified: ${form.legalBusinessName || 'Registered Entity'}${detectedState ? ` • ${detectedState}` : ''}`,
    })
  }

  const validate = () => {
    const next = {}
    if (!form.legalBusinessName.trim()) next.legalBusinessName = 'Legal Business Name is required'
    if (!form.displayName.trim()) next.displayName = 'Business Display Name is required'
    if (!form.businessEmail.trim() || !EMAIL_REGEX.test(form.businessEmail.trim())) {
      next.businessEmail = 'Valid Business Email is required'
    }
    if (!form.contactPhone.trim()) next.contactPhone = 'Contact Phone is required'
    if (form.gstStatus !== 'Unregistered') {
      if (!gstinUpper) {
        next.gstin = 'GSTIN is required for GST Registered / Composition businesses'
      } else if (!GSTIN_REGEX.test(gstinUpper)) {
        next.gstin = 'Invalid GSTIN format (e.g., 29AABCA4829K1Z5)'
      }
      if (!form.stateCode.trim()) {
        next.stateCode = 'State Code is required for GST Registered / Composition businesses'
      }
    }
    if (panUpper && !PAN_REGEX.test(panUpper)) {
      next.panNumber = 'Invalid PAN format (e.g., AABCA4829K)'
    }
    if (form.taxContactEmail.trim() && !EMAIL_REGEX.test(form.taxContactEmail.trim())) {
      next.taxContactEmail = 'Invalid Tax Contact Email'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSaveDraft = () => {
    try {
      localStorage.setItem(`${DRAFT_KEY}-${companyId}`, JSON.stringify(form))
      setHasDraft(true)
      addToast({
        title: 'Draft saved',
        message: 'Business profile draft saved locally.',
        type: 'info',
      })
    } catch {
      // ignore
    }
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    if (!validate()) {
      addToast({
        title: 'Please check required fields',
        message: 'Fill in required business and tax fields.',
        type: 'error',
      })
      return
    }
    const normalized = {
      ...form,
      gstin: gstinUpper,
      panNumber: panUpper,
    }

    // Record Business Profile Change History (Change 46)
    const diffs = Object.keys(normalized)
      .filter((k) => String(savedSnapshot[k] || '') !== String(normalized[k] || ''))
      .map((k) => ({
        field: k,
        previous: k === 'logoUrl' ? (savedSnapshot[k] ? 'Previous logo' : 'None') : String(savedSnapshot[k] || '—'),
        updated: k === 'logoUrl' ? (normalized[k] ? 'Updated logo' : 'Removed') : String(normalized[k] || '—'),
      }))

    if (diffs.length > 0) {
      const entry = {
        id: `bph-${Date.now()}`,
        updatedAt: new Date().toISOString(),
        userName: currentUser?.name || 'Admin',
        userEmail: currentUser?.email || '',
        changes: diffs,
      }
      const nextHistory = [entry, ...changeHistory].slice(0, 25)
      setChangeHistory(nextHistory)
      try {
        localStorage.setItem(`${HISTORY_KEY}-${companyId}`, JSON.stringify(nextHistory))
      } catch {
        // ignore
      }
    }

    updateTenantSettingsGroup(companyId, 'businessProfile', normalized, 'Business Profile & Tax saved')
    setSavedSnapshot(normalized)
    try {
      localStorage.removeItem(`${DRAFT_KEY}-${companyId}`)
      setHasDraft(false)
    } catch {
      // ignore
    }
  }

  const handleReset = () => {
    if (isDirty && !window.confirm('You have unsaved changes. Discard changes and reset?')) {
      return
    }
    resetTenantSettingsGroup(companyId, 'businessProfile', 'Business Profile reset')
    const fresh = getTicketSettings(companyId).businessProfile || {}
    setForm((prev) => ({ ...prev, ...fresh }))
    setSavedSnapshot((prev) => ({ ...prev, ...fresh }))
    setErrors({})
    try {
      localStorage.removeItem(`${DRAFT_KEY}-${companyId}`)
      setHasDraft(false)
    } catch {
      // ignore
    }
  }

  return (
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Business Profile &amp; Tax</span>
            </div>
            <h1 className="business-profile-settings-business-profile-tax-title">
              Business Profile &amp; Tax
              {isDirty && <Badge tone="amber">Unsaved Changes</Badge>}
              {hasDraft && <Badge tone="sky">Draft Saved</Badge>}
            </h1>
            <p className="page-subtitle">
              Manage your organization identity, logo, billing address, GSTIN, and PAN details
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" variant="secondary" onClick={handleSaveDraft}>
              Save as Draft
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      )}

      {/* Business Information */}
      <div className="card-roomy">
        <div className="card-title-row">
          <Building2 className="icon-md-primary" />
          <span>Business Information</span>
        </div>

        {/* Logo Upload with Preview & Validation (Change 44) */}
        <div className="business-profile-settings-business-logo-panel">
          <div className="business-profile-settings-icon-box">
            {form.logoUrl ? (
              <img src={form.logoUrl} alt="Business logo" className="business-profile-settings-image" />
            ) : (
              <Building2 className="business-profile-settings-building2-icon" />
            )}
          </div>
          <div className="field-stack">
            <div className="text-small-semibold-title">Business Logo</div>
            <div className="text-tiny-muted">
              PNG, JPG, WEBP or SVG · Min 64×64px · Max 2048×2048px · Max 2 MB
              {logoMeta && ` • Uploaded: ${logoMeta.width}×${logoMeta.height}px (${logoMeta.sizeKb} KB)`}
            </div>
            <div className="wrap-row">
              <label className="business-profile-settings-replace-logo-field-label">
                <Upload className="icon-sm" />
                <span>{form.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="is-hidden" />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((p) => ({ ...p, logoUrl: '' }))
                    setLogoMeta(null)
                  }}
                  className="business-profile-settings-remove-button"
                >
                  <Trash2 className="icon-sm" /> Remove
                </button>
              )}
            </div>
            {logoError && (
              <div className="business-profile-settings-logo-error-row">
                <AlertCircle className="icon-sm" />
                <span>{logoError}</span>
              </div>
            )}
          </div>
        </div>

        <div className="two-column-grid">
          <Input
            label="Legal Business Name"
            value={form.legalBusinessName}
            onChange={(e) => setForm({ ...form, legalBusinessName: e.target.value })}
            error={errors.legalBusinessName}
            required
          />
          <Input
            label="Business Display Name"
            value={form.displayName}
            onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            error={errors.displayName}
            required
          />
          <Input
            label="Business Email"
            type="email"
            value={form.businessEmail}
            onChange={(e) => setForm({ ...form, businessEmail: e.target.value })}
            error={errors.businessEmail}
            required
          />
          <Input
            label="Contact Phone"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            error={errors.contactPhone}
            required
          />
          <Input
            label="Website URL"
            placeholder="https://example.com"
            value={form.websiteUrl}
            onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
          />

          {/* Business Address Autocomplete (Change 41) */}
          <div className="anchor">
            <Input
              label="Business Address (Autocomplete)"
              placeholder="Type street, city, or postal code..."
              value={form.businessAddress}
              onFocus={() => setAddressQueryOpen(true)}
              onBlur={() => setTimeout(() => setAddressQueryOpen(false), 180)}
              onChange={(e) => {
                setForm({ ...form, businessAddress: e.target.value })
                setAddressQueryOpen(true)
              }}
            />
            {addressQueryOpen && matchingAddresses.length > 0 && (
              <div className="business-profile-settings-box">
                {matchingAddresses.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onMouseDown={() => {
                      setForm((prev) => ({
                        ...prev,
                        businessAddress: s.address,
                        city: s.city,
                        state: s.state,
                        postalCode: s.postalCode,
                      }))
                      setAddressQueryOpen(false)
                    }}
                    className="business-profile-settings-label-button"
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Input
            label="Country"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />
          <Input
            label="State"
            value={form.state}
            onChange={(e) => setForm({ ...form, state: e.target.value })}
          />
          <Input
            label="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
          />
          <Input
            label="Postal Code"
            value={form.postalCode}
            onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
          />
        </div>
      </div>

      {/* Tax Information (Changes 42 & 43) */}
      <div className="card-roomy">
        <div className="wrap-bar-lg">
          <div className="card-title-row">
            <FileText className="icon-md-primary" />
            <span>Tax Information</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<ShieldCheck className="icon-sm" />}
            onClick={handleVerifyTaxDetails}
          >
            Verify GSTIN / PAN
          </Button>
        </div>

        {taxVerified && (
          <div
            className={`business-profile-settings-message-panel ${
              taxVerified.ok
                ? 'business-profile-settings-message-panel-ok'
                : 'business-profile-settings-message-panel-not-ok'
            }`}
          >
            {taxVerified.ok ? <CheckCircle2 className="icon-md-fixed" /> : <AlertCircle className="icon-md-fixed" />}
            <span>{taxVerified.message}</span>
          </div>
        )}

        <div className="two-column-grid">
          <Select
            label="Business Registration Type"
            value={form.registrationType}
            onChange={(e) => setForm({ ...form, registrationType: e.target.value })}
            options={[
              { value: 'Private Limited', label: 'Private Limited' },
              { value: 'LLP', label: 'LLP' },
              { value: 'Partnership', label: 'Partnership' },
              { value: 'Proprietorship', label: 'Proprietorship' },
              { value: 'Public Limited', label: 'Public Limited' },
            ]}
          />
          <Select
            label="GST Registration Status"
            value={form.gstStatus}
            onChange={(e) => setForm({ ...form, gstStatus: e.target.value })}
            options={[
              { value: 'Registered', label: 'GST Registered' },
              { value: 'Unregistered', label: 'Unregistered' },
              { value: 'Composition', label: 'Composition Scheme' },
            ]}
          />

          {/* GSTIN & State Code dynamically shown & mandatory when GST Registered / Composition (Change 43) */}
          {form.gstStatus !== 'Unregistered' && (
            <>
              <div>
                <Input
                  label="GSTIN"
                  placeholder="29AABCA4829K1Z5"
                  value={form.gstin}
                  onChange={(e) => {
                    setForm({ ...form, gstin: e.target.value.toUpperCase() })
                    setTaxVerified(null)
                  }}
                  error={errors.gstin}
                  required
                />
                {gstinUpper && (
                  <p className={`business-profile-settings-valid-character-gstin-text ${gstinValid ? 'text-success-dark' : 'text-danger'}`}>
                    {gstinValid ? 'Valid 15-character GSTIN format' : 'Invalid GSTIN format (e.g., 29AABCA4829K1Z5)'}
                  </p>
                )}
              </div>
              <Input
                label="State / State Code"
                placeholder="e.g., Karnataka (29)"
                value={form.stateCode}
                onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
                error={errors.stateCode}
                required
              />
            </>
          )}

          <div>
            <Input
              label="PAN Number"
              placeholder="AABCA4829K"
              value={form.panNumber}
              onChange={(e) => {
                setForm({ ...form, panNumber: e.target.value.toUpperCase() })
                setTaxVerified(null)
              }}
              error={errors.panNumber}
            />
            {panUpper && (
              <p className={`business-profile-settings-valid-character-gstin-text ${panValid ? 'text-success-dark' : 'text-danger'}`}>
                {panValid ? 'Valid 10-character PAN format' : 'Invalid PAN format (e.g., AABCA4829K)'}
              </p>
            )}
          </div>

          <Input
            label="Billing Address"
            value={form.billingAddress}
            onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
          />
          <Input
            label="Tax Contact Name"
            value={form.taxContactName}
            onChange={(e) => setForm({ ...form, taxContactName: e.target.value })}
          />
          <Input
            label="Tax Contact Email"
            type="email"
            value={form.taxContactEmail}
            onChange={(e) => setForm({ ...form, taxContactEmail: e.target.value })}
            error={errors.taxContactEmail}
          />
          <Input
            label="Tax Contact Phone"
            value={form.taxContactPhone}
            onChange={(e) => setForm({ ...form, taxContactPhone: e.target.value })}
          />
        </div>
      </div>

      {/* Business Profile Change History (Change 46) */}
      <div className="card">
        <div className="bar">
          <div className="card-title-row">
            <History className="icon-md-primary" />
            <span>Business Profile Change History</span>
          </div>
          <Badge tone="slate">{changeHistory.length} updates</Badge>
        </div>

        {changeHistory.length === 0 ? (
          <p className="text-small-muted">
            No profile modifications recorded yet. Saved changes will appear here with previous and updated values.
          </p>
        ) : (
          <div className="stack-sm">
            {changeHistory.map((item) => (
              <div key={item.id} className="business-profile-settings-user-name-panel">
                <div className="bar-small-text">
                  <span className="text-semibold-title">
                    {item.userName} {item.userEmail ? `(${item.userEmail})` : ''}
                  </span>
                  <span className="text-muted">{formatDateTime(item.updatedAt)}</span>
                </div>
                <div className="stack-tight">
                  {item.changes.map((c, idx) => (
                    <div key={idx} className="business-profile-settings-field-row">
                      <span className="business-profile-settings-field-label">{c.field}:</span>
                      <span className="business-profile-settings-previous-label">{c.previous}</span>
                      <span>→</span>
                      <span className="business-profile-settings-updated-label">{c.updated}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  )
}
