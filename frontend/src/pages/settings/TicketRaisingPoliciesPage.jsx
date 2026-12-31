import { useState } from 'react'
import { FileCheck2, Plus, RotateCcw, Save, Trash2 } from 'lucide-react'
import { Button, Form, Input, Select, Textarea, Toggle } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  resetTenantSettingsGroup,
  selectTicketSettings,
  updateTenantSettingsGroup,
} from '@/redux/slices/financeSlice'

export default function TicketRaisingPoliciesPage({ embedded = false }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const companyId = currentUser?.companyId

  const saved = selectTicketSettings(store.getState(), companyId).ticketRaisingPolicies || {}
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
    dispatch(updateTenantSettingsGroup(companyId || 'comp-nexora', 'ticketRaisingPolicies', form, 'Ticket Raising Policies saved'))
  }

  const handleReset = () => {
    dispatch(resetTenantSettingsGroup(companyId, 'ticketRaisingPolicies', 'Raising policies reset'))
    const fresh = selectTicketSettings(store.getState(), companyId).ticketRaisingPolicies || {}
    setForm((prev) => ({ ...prev, ...fresh }))
  }

  return (
    <Form onSubmit={handleSave} noValidate className="stack-xl">
      {!embedded && (
        <div className="stack-column-gap-4 between page-header">
          <div>
            <div className="text-small text-muted mb-1">
              Company Settings <span className="text-pale dot-separator">/</span>{' '}
              <span className="medium text-title">Ticket Raising Policies</span>
            </div>
            <h1 className="page-title">
              Ticket Raising Policies
            </h1>
            <p className="text-body text-muted mt-0-5">
              Control customer ticket creation access, required fields, categories, and attachment limits
            </p>
          </div>

          <div className="row gap-2-5">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<RotateCcw className="icon-md" />}
              onClick={handleReset}
            >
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
        <h2 className="row text-body gap-2-bold-strong">
          <FileCheck2 className="icon-md text-primary" /> Customer Ticket Access
        </h2>
        <div className="grid-1 gap-4 card-grid">
          {[
            { key: 'allowTicketCreation', label: 'Allow Ticket Creation' },
            { key: 'requireCustomerLogin', label: 'Require Customer Login' },
            { key: 'allowGuestSubmission', label: 'Allow Guest Submission' },
            { key: 'enablePrioritySelection', label: 'Enable Priority Selection' },
            { key: 'enableAttachmentUploads', label: 'Enable Attachment Uploads' },
            { key: 'preventDuplicateOpenTickets', label: 'Duplicate Ticket Restriction' },
          ].map((item) => (
            <div key={item.key} className="row rounded-3-border between p-3-5">
              <span className="text-small text-semibold text-body-2">{item.label}</span>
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
        <h2 className="text-body bold text-strong-2">Ticket Form Field Rules</h2>
        <div className="grid-1 gap-4 card-grid">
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
        <h2 className="text-body bold text-strong-2">Ticket Categories</h2>
        <div className="flex-gap-2 max-w-112">
          <Input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Add custom category..."
          />
          <Button type="button" variant="secondary" leftIcon={<Plus className="icon-md" />} onClick={handleAddCategory}>
            Add
          </Button>
        </div>
        <div className="divided-list rounded-3-border overflow-hidden">
          {form.categories.map((cat) => (
            <div key={cat.id} className="row between gap-3 p-2-5x4 bg-surface">
              <span className="text-small text-semibold-title">{cat.name}</span>
              <div className="row gap-3">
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
                <Button
                  variant="plain"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      categories: prev.categories.filter((c) => c.id !== cat.id),
                    }))
                  }
                  className="p-1-5-rounded-2 delete-button hover-bg-danger-50"
                  aria-label={`Remove ${cat.name}`}
                >
                  <Trash2 className="icon-sm" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Additional Rules */}
      <div className="card">
        <h2 className="text-body bold text-strong-2">Additional Submission Rules</h2>
        <div className="grid-1 gap-4 three-column-grid">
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
    </Form>
  )
}
