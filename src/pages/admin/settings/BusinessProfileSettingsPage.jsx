import { useState } from 'react'
import { Building2, FileText, RotateCcw, Save, Trash2, Upload } from 'lucide-react'
import { Button, Input, Select } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function BusinessProfileSettingsPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)
  const tenants = usePlatformStore((s) => s.tenants)
  const addToast = useToastStore((s) => s.addToast)
  const companyId = currentUser?.companyId || tenants[0]?.id || 'comp-nexora'

  const tenant = tenants.find((t) => t.id === companyId)
  const saved = getTicketSettings(companyId).businessProfile || {}

  const [form, setForm] = useState({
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
  })
  const [errors, setErrors] = useState({})

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  const validate = () => {
    const next = {}
    if (!form.legalBusinessName.trim()) next.legalBusinessName = 'Legal Business Name is required'
    if (!form.displayName.trim()) next.displayName = 'Business Display Name is required'
    if (!form.businessEmail.trim() || !EMAIL_REGEX.test(form.businessEmail.trim())) {
      next.businessEmail = 'Valid Business Email is required'
    }
    if (!form.contactPhone.trim()) next.contactPhone = 'Contact Phone is required'
    if (form.gstStatus === 'Registered' && form.gstin.trim() && !GSTIN_REGEX.test(form.gstin.trim().toUpperCase())) {
      next.gstin = 'Invalid GSTIN format (e.g., 29AABCA4829K1Z5)'
    }
    if (form.panNumber.trim() && !PAN_REGEX.test(form.panNumber.trim().toUpperCase())) {
      next.panNumber = 'Invalid PAN format (e.g., AABCA4829K)'
    }
    if (form.taxContactEmail.trim() && !EMAIL_REGEX.test(form.taxContactEmail.trim())) {
      next.taxContactEmail = 'Invalid Tax Contact Email'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    if (!validate()) {
      addToast({
        title: 'Please check required fields',
        message: 'Fill in Business Name, Email, and Contact Phone (or fix GSTIN/PAN format).',
        type: 'error',
      })
      return
    }
    updateTenantSettingsGroup(
      companyId,
      'businessProfile',
      {
        ...form,
        gstin: form.gstin.trim().toUpperCase(),
        panNumber: form.panNumber.trim().toUpperCase(),
      },
      'Business Profile & Tax saved'
    )
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'businessProfile', 'Business Profile reset')
    const fresh = getTicketSettings(companyId).businessProfile || {}
    setForm((prev) => ({ ...prev, ...fresh }))
    setErrors({})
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
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Business Profile &amp; Tax
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage your organization identity, logo, billing address, GSTIN, and PAN details
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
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

        {/* Logo Upload */}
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
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{form.logoUrl ? 'Replace Logo' : 'Upload Logo'}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {form.logoUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, logoUrl: '' }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              )}
            </div>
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
          <Input
            label="Business Address"
            value={form.businessAddress}
            onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
          />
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

      {/* Tax Information */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <FileText className="w-4 h-4 text-brand-600" />
          <span>Tax Information</span>
        </div>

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
          <Input
            label="GSTIN"
            placeholder="29AABCA4829K1Z5"
            value={form.gstin}
            onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
            error={errors.gstin}
          />
          <Input
            label="PAN Number"
            placeholder="AABCA4829K"
            value={form.panNumber}
            onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
            error={errors.panNumber}
          />
          <Input
            label="Billing Address"
            value={form.billingAddress}
            onChange={(e) => setForm({ ...form, billingAddress: e.target.value })}
          />
          <Input
            label="State / State Code"
            placeholder="e.g., Karnataka (29)"
            value={form.stateCode}
            onChange={(e) => setForm({ ...form, stateCode: e.target.value })}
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
    </form>
  )
}
