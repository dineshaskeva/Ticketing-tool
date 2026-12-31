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
    <form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="page-header">
          <div>
            <div className="stat-label">
              Company Settings <span className="dot-separator">/</span>{' '}
              <span className="text-medium-weight-title">Ticket Raising Policies</span>
            </div>
            <h1 className="page-title">
              Ticket Raising Policies
            </h1>
            <p className="page-subtitle">
              Control customer ticket creation access, required fields, categories, and attachment limits
            </p>
          </div>

          <div className="row-md">
            <Button type="button" variant="secondary" leftIcon={<RotateCcw className="icon-md" />} onClick={handleReset}>
              Reset
            </Button>
            <Button type="button" leftIcon={<Save className="icon-md" />} onClick={handleSave}>
              Save Policies
            </Button>
          </div>
        </div>
      )}

      {/* Customer Ticket Access */}
      <div className="card">
        <h2 className="card-title-row">
          <FileCheck2 className="icon-md-primary" /> Customer Ticket Access
        </h2>
        <div className="card-grid">
          {[
            { key: 'allowTicketCreation', label: 'Allow Ticket Creation' },
            { key: 'requireCustomerLogin', label: 'Require Customer Login' },
            { key: 'allowGuestSubmission', label: 'Allow Guest Submission' },
            { key: 'enablePrioritySelection', label: 'Enable Priority Selection' },
            { key: 'enableAttachmentUploads', label: 'Enable Attachment Uploads' },
            { key: 'preventDuplicateOpenTickets', label: 'Duplicate Ticket Restriction' },
          ].map((item) => (
            <div key={item.key} className="ticket-raising-policies-label-panel">
              <span className="text-small-semibold-body">{item.label}</span>
              <Toggle
                checked={Boolean(form[item.key])}
                onChange={(v) => setForm({ ...form, [item.key]: v })}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Ticket Fields */}
      <div className="card">
        <h2 className="card-title">Ticket Form Field Rules</h2>
        <div className="card-grid">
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
      <div className="card">
        <h2 className="card-title">Ticket Categories</h2>
        <div className="ticket-raising-policies-add-row">
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Add custom category..."
          />
          <Button type="button" variant="secondary" leftIcon={<Plus className="icon-md" />} onClick={handleAddCategory}>
            Add
          </Button>
        </div>
        <div className="ticket-raising-policies-block">
          {form.categories.map((cat) => (
            <div key={cat.id} className="ticket-raising-policies-name-bar">
              <span className="text-small-semibold-title">{cat.name}</span>
              <div className="row-lg">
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
                  className="ticket-raising-policies-form-button"
                  aria-label={`Remove ${cat.name}`}
                >
                  <Trash2 className="icon-sm" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Additional Rules */}
      <div className="card">
        <h2 className="card-title">Additional Submission Rules</h2>
        <div className="three-column-grid">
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
