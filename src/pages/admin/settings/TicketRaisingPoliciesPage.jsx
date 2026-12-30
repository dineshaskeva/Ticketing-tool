import { useState } from 'react'
import { FileCheck2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { Button, Input, Select, Textarea, Toggle } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'

export default function TicketRaisingPoliciesPage({ embedded = false }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const companyId = currentUser?.companyId
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const updateTenantSettingsGroup = useFinanceStore((s) => s.updateTenantSettingsGroup)
  const resetTenantSettingsGroup = useFinanceStore((s) => s.resetTenantSettingsGroup)

  const saved = getTicketSettings(companyId).ticketRaisingPolicies || {}
  const [form, setForm] = useState({
    allowTicketCreation: saved.allowTicketCreation !== false,
    requireCustomerLogin: Boolean(saved.requireCustomerLogin),
    allowGuestSubmission: saved.allowGuestSubmission !== false,
    enablePrioritySelection: saved.enablePrioritySelection !== false,
    enableAttachmentUploads: saved.enableAttachmentUploads !== false,
    fields: saved.fields || {
      subject: 'required',
      description: 'required',
      category: 'required',
      priority: 'optional',
      attachment: 'optional',
      contactInfo: 'optional',
    },
    categories: saved.categories || [
      { id: 'cat-bug', name: 'Bug', active: true },
      { id: 'cat-tech', name: 'Technical Issue', active: true },
      { id: 'cat-query', name: 'General Query', active: true },
      { id: 'cat-feature', name: 'Feature Request', active: true },
      { id: 'cat-account', name: 'Account Issue', active: true },
      { id: 'cat-other', name: 'Other', active: true },
    ],
    maxAttachmentSizeMb: saved.maxAttachmentSizeMb || 10,
    allowedFileTypes: saved.allowedFileTypes || '.png,.jpg,.jpeg,.pdf,.txt,.log,.zip',
    preventDuplicateOpenTickets: Boolean(saved.preventDuplicateOpenTickets),
    creationAvailability: saved.creationAvailability || '24_7',
    instructions:
      saved.instructions ||
      'Please include clear steps to reproduce or screenshots for faster resolution.',
  })
  const [newCategory, setNewCategory] = useState('')

  const handleAddCategory = () => {
    const clean = newCategory.trim()
    if (!clean) return
    if (form.categories.some((c) => c.name.toLowerCase() === clean.toLowerCase())) return
    setForm((prev) => ({
      ...prev,
      categories: [...prev.categories, { id: `cat-${Date.now()}`, name: clean, active: true }],
    }))
    setNewCategory('')
  }

  const handleSave = (e) => {
    e?.preventDefault?.()
    updateTenantSettingsGroup(companyId || 'comp-nexora', 'ticketRaisingPolicies', form, 'Ticket Raising Policies saved')
  }

  const handleReset = () => {
    resetTenantSettingsGroup(companyId, 'ticketRaisingPolicies', 'Raising policies reset')
    const fresh = getTicketSettings(companyId).ticketRaisingPolicies || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              Company Settings <span className="mx-1.5 text-slate-300">/</span>{' '}
              <span className="text-slate-800 font-medium">Ticket Raising Policies</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Ticket Raising Policies
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Control customer ticket creation access, required fields, categories, and attachment limits
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="w-4 h-4" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="w-4 h-4" />} onClick={handleSave}>
              Save Policies
            </Button>
          </div>
        </div>
      )}

      {/* Customer Ticket Access */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-brand-600" /> Customer Ticket Access
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'allowTicketCreation', label: 'Allow Ticket Creation' },
            { key: 'requireCustomerLogin', label: 'Require Customer Login' },
            { key: 'allowGuestSubmission', label: 'Allow Guest Submission' },
            { key: 'enablePrioritySelection', label: 'Enable Priority Selection' },
            { key: 'enableAttachmentUploads', label: 'Enable Attachment Uploads' },
            { key: 'preventDuplicateOpenTickets', label: 'Duplicate Ticket Restriction' },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200">
              <span className="text-xs font-semibold text-slate-700">{item.label}</span>
              <Toggle
                checked={Boolean(form[item.key])}
                onChange={(v) => setForm({ ...form, [item.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Ticket Fields */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Ticket Form Field Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'subject', label: 'Ticket Subject' },
            { key: 'description', label: 'Description' },
            { key: 'category', label: 'Category' },
            { key: 'priority', label: 'Priority' },
            { key: 'attachment', label: 'Attachment' },
            { key: 'contactInfo', label: 'Contact Information' },
          ].map((f) => (
            <Select
              key={f.key}
              label={f.label}
              value={form.fields[f.key] || 'optional'}
              onChange={(e) =>
                setForm({
                  ...form,
                  fields: { ...form.fields, [f.key]: e.target.value },
                })
              }
              options={[
                { value: 'required', label: 'Required' },
                ...(f.key === 'description' ? [] : [{ value: 'optional', label: 'Optional' }]),
              ]}
            />
          ))}
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Ticket Categories</h2>
        <div className="flex gap-2 max-w-md">
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Add custom category..."
          />
          <Button type="button" variant="secondary" leftIcon={<Plus className="w-4 h-4" />} onClick={handleAddCategory}>
            Add
          </Button>
        </div>
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
          {form.categories.map((cat) => (
            <div key={cat.id} className="px-4 py-2.5 flex items-center justify-between gap-3 bg-white">
              <span className="text-xs font-semibold text-slate-800">{cat.name}</span>
              <div className="flex items-center gap-3">
                <Toggle
                  checked={cat.active}
                  onChange={(v) =>
                    setForm((prev) => ({
                      ...prev,
                      categories: prev.categories.map((c) =>
                        c.id === cat.id ? { ...c, active: v } : c
                      ),
                    }))
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      categories: prev.categories.filter((c) => c.id !== cat.id),
                    }))
                  }
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                  aria-label={`Remove ${cat.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Additional Rules */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Additional Submission Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input
            label="Max Attachment Size (MB)"
            type="number"
            min={1}
            max={50}
            value={form.maxAttachmentSizeMb}
            onChange={(e) => setForm({ ...form, maxAttachmentSizeMb: Number(e.target.value) || 5 })}
          />
          <Input
            label="Allowed File Types"
            value={form.allowedFileTypes}
            onChange={(e) => setForm({ ...form, allowedFileTypes: e.target.value })}
          />
          <Select
            label="Ticket Creation Availability"
            value={form.creationAvailability}
            onChange={(e) => setForm({ ...form, creationAvailability: e.target.value })}
            options={[
              { value: '24_7', label: '24/7 Always Open' },
              { value: 'business_hours', label: 'Business Hours Only' },
            ]}
          />
        </div>
        <Textarea
          label="Customer Instructions Before Submission"
          rows={2}
          value={form.instructions}
          onChange={(e) => setForm({ ...form, instructions: e.target.value })}
        />
      </div>
    </form>
  )
}
