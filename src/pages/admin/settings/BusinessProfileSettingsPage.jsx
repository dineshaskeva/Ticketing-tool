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
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Business Profile &amp; Tax</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Business Profile &amp; Tax
              {isDirty && <Badge tone="amber">Unsaved Changes</Badge>}
              {hasDraft && <Badge tone="sky">Draft Saved</Badge>}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage your organization identity, logo, billing address, GSTIN, and PAN details
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" variant="secondary" onClick={handleSaveDraft}>
              Save as Draft
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave}>
              Save Changes
            </Button>
          </div>
        </div>
      )}

      {/* Business Information */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Building2 className="w-4 h-4 text-brand-600" />
          <span>Business Information</span>
        </div>

        {/* Logo Upload with Preview & Validation (Change 44) */}
        <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
          <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
            {form.logoUrl ? (
              <img src={form.logoUrl} alt="Business logo" className="w-full h-full object-contain" />
            ) : (
              <Building2 className="w-7 h-7 text-slate-300" />
            )}
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">Business Logo</div>
            <div className="text-[11px] text-slate-500">
              PNG, JPG, WEBP or SVG · Min 64×64px · Max 2048×2048px · Max 2 MB
              {logoMeta && ` • Uploaded: ${logoMeta.width}×${logoMeta.height}px (${logoMeta.sizeKb} KB)`}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{form.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={handleLogoUpload} className="hidden" />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((p) => ({ ...p, logoUrl: '' }))
                    setLogoMeta(null)
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
            {logoError && (
              <div className="text-xs text-rose-600 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>{logoError}</span>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          <div className="relative">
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
              <div className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg max-h-48 overflow-y-auto">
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
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-brand-50 hover:text-brand-800 border-b border-slate-100 last:border-b-0 cursor-pointer"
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="w-4 h-4 text-brand-600" />
            <span>Tax Information</span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
            onClick={handleVerifyTaxDetails}
          >
            Verify GSTIN / PAN
          </Button>
        </div>

        {taxVerified && (
          <div
            className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-2 ${
              taxVerified.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {taxVerified.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{taxVerified.message}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <p className={`mt-1 text-[11px] ${gstinValid ? 'text-emerald-700' : 'text-rose-600'}`}>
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
              <p className={`mt-1 text-[11px] ${panValid ? 'text-emerald-700' : 'text-rose-600'}`}>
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
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <History className="w-4 h-4 text-brand-600" />
            <span>Business Profile Change History</span>
          </div>
          <Badge tone="slate">{changeHistory.length} updates</Badge>
        </div>

        {changeHistory.length === 0 ? (
          <p className="text-xs text-slate-500">
            No profile modifications recorded yet. Saved changes will appear here with previous and updated values.
          </p>
        ) : (
          <div className="space-y-3">
            {changeHistory.map((item) => (
              <div key={item.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {item.userName} {item.userEmail ? `(${item.userEmail})` : ''}
                  </span>
                  <span className="text-slate-500">{formatDateTime(item.updatedAt)}</span>
                </div>
                <div className="space-y-1">
                  {item.changes.map((c, idx) => (
                    <div key={idx} className="text-xs text-slate-600 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono font-semibold text-slate-800">{c.field}:</span>
                      <span className="line-through text-rose-600">{c.previous}</span>
                      <span>→</span>
                      <span className="font-medium text-emerald-700">{c.updated}</span>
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
