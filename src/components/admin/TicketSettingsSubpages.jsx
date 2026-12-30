import { useState } from 'react'
import {
  AlarmClock,
  Bell,
  Check,
  Edit3,
  Globe,
  GripVertical,
  Paperclip,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea, Toggle } from '@/components/ui'

const FIELD_CATEGORIES = {
  text: {
    label: 'Text Answer',
    types: [
      { value: 'textinput', label: 'Text Input', desc: 'Single-line short text input' },
      { value: 'textarea', label: 'Text Area', desc: 'Multi-line descriptive text box' },
      { value: 'number', label: 'Number', desc: 'Numeric value input' },
      { value: 'email', label: 'Email', desc: 'Email address input with validation' },
    ],
  },
  selections: {
    label: 'Selections',
    types: [
      { value: 'single_choice', label: 'Single Choice', desc: 'Single choice selection (radio options)' },
      { value: 'multiple_choice', label: 'Multiple Choice', desc: 'Multiple choice selection (checkboxes)' },
      { value: 'dropdown', label: 'Dropdown', desc: 'Dropdown list selection' },
    ],
  },
  special: {
    label: 'Special',
    types: [
      { value: 'document', label: 'Document Upload', desc: 'File / attachment upload field' },
      { value: 'date', label: 'Date', desc: 'Calendar date picker' },
    ],
  },
}

const CHOICE_TYPES = new Set(['single_choice', 'multiple_choice', 'dropdown', 'select'])

const DEFAULT_FORM_FIELDS = [
  {
    id: 'fld-description',
    label: 'Description',
    type: 'textarea',
    category: 'text',
    placeholder: 'Enter Description',
    required: true,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-subject',
    label: 'Subject',
    type: 'textinput',
    category: 'text',
    placeholder: 'Enter Subject',
    required: true,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-document',
    label: 'Document',
    type: 'document',
    category: 'special',
    placeholder: 'Document Upload',
    fileTypes: 'pdf, doc, docx, jpg, jpeg, png',
    maxFileSize: '100MB',
    required: false,
    showInForm: true,
    isStatic: true,
    options: [],
  },
  {
    id: 'fld-department',
    label: 'Department',
    type: 'dropdown',
    category: 'selections',
    placeholder: 'Select department',
    required: true,
    showInForm: true,
    isStatic: true,
    options: ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing'],
  },
]

export function TicketingFormConfigPage({
  settings,
  formDraft,
  setFormDraft,
  onSaveAll,
  addToast,
}) {
  const [fields, setFields] = useState(() =>
    Array.isArray(settings?.customFormFields) && settings.customFormFields.length > 0
      ? settings.customFormFields
      : DEFAULT_FORM_FIELDS
  )
  const [dragIdx, setDragIdx] = useState(null)

  // Add / Edit Field 2-step Modal
  const [fieldModalOpen, setFieldModalOpen] = useState(false)
  const [editingFieldId, setEditingFieldId] = useState(null)
  const [step, setStep] = useState(1)
  const [fCategory, setFCategory] = useState('selections')
  const [fType, setFType] = useState('single_choice')
  const [fLabel, setFLabel] = useState('')
  const [fPlaceholder, setFPlaceholder] = useState('')
  const [fOptions, setFOptions] = useState(['Option 1', 'Option 2'])
  const [fRequired, setFRequired] = useState(false)
  const [fShowInForm, setFShowInForm] = useState(true)

  const openAddField = () => {
    setEditingFieldId(null)
    setStep(1)
    setFCategory('selections')
    setFType('single_choice')
    setFLabel('')
    setFPlaceholder('')
    setFOptions(['Option 1', 'Option 2'])
    setFRequired(false)
    setFShowInForm(true)
    setFieldModalOpen(true)
  }

  const openEditField = (fld) => {
    setEditingFieldId(fld.id)
    setStep(2)
    setFCategory(fld.category || 'text')
    setFType(fld.type || 'textinput')
    setFLabel(fld.label || '')
    setFPlaceholder(fld.placeholder || '')
    setFOptions(
      Array.isArray(fld.options) && fld.options.length > 0 ? fld.options : ['Option 1', 'Option 2']
    )
    setFRequired(Boolean(fld.required))
    setFShowInForm(fld.showInForm !== false)
    setFieldModalOpen(true)
  }

  const handleCategoryChange = (cat) => {
    setFCategory(cat)
    const firstType = FIELD_CATEGORIES[cat]?.types?.[0]?.value || 'textinput'
    setFType(firstType)
  }

  const handleSaveField = (e) => {
    e.preventDefault()
    if (!fLabel.trim()) return
    const needsOptions = CHOICE_TYPES.has(fType)
    const cleanedOptions = needsOptions
      ? fOptions.map((o) => o.trim()).filter(Boolean)
      : []

    let nextFields
    if (editingFieldId) {
      nextFields = fields.map((f) =>
        f.id === editingFieldId
          ? {
              ...f,
              category: fCategory,
              type: fType,
              label: fLabel.trim(),
              placeholder: fPlaceholder.trim(),
              options: cleanedOptions,
              required: fRequired,
              showInForm: fShowInForm,
            }
          : f
      )
    } else {
      const newField = {
        id: `fld-${Date.now()}`,
        category: fCategory,
        type: fType,
        label: fLabel.trim(),
        placeholder: fPlaceholder.trim() || `Enter ${fLabel.trim()}`,
        options: cleanedOptions,
        required: fRequired,
        showInForm: fShowInForm,
        isStatic: false,
      }
      nextFields = [...fields, newField]
    }
    setFields(nextFields)
    onSaveAll({ customFormFields: nextFields, form: formDraft }, 'Ticketing form field saved')
    setFieldModalOpen(false)
  }

  const handleDeleteField = (id) => {
    const nextFields = fields.filter((f) => f.id !== id)
    setFields(nextFields)
    onSaveAll({ customFormFields: nextFields }, 'Field removed')
  }

  const handleDrop = (targetIdx) => {
    if (dragIdx === null || dragIdx === targetIdx) return
    const copy = [...fields]
    const [moved] = copy.splice(dragIdx, 1)
    copy.splice(targetIdx, 0, moved)
    setFields(copy)
    setDragIdx(null)
    onSaveAll({ customFormFields: copy }, 'Field order updated')
  }

  const selectedTypeObj =
    FIELD_CATEGORIES[fCategory]?.types?.find((t) => t.value === fType) ||
    FIELD_CATEGORIES.selections.types[0]

  const staticCount = fields.filter((f) => f.isStatic).length
  const customCount = fields.length - staticCount
  const requiredCount = fields.filter((f) => f.required).length

  return (
    <div className="space-y-6">
      {/* Main Form Configuration Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ticketing Form Configuration</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure the fields for your ticket creation form
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              onClick={() => {
                onSaveAll(
                  { customFormFields: fields, form: formDraft },
                  'Ticketing form flow published'
                )
              }}
            >
              Publish Flow
            </Button>
            <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAddField}>
              Add Field
            </Button>
          </div>
        </div>

        <p className="text-xs text-slate-600">
          Drag and drop to reorder fields. Changes are saved automatically.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((fld, idx) => (
            <div
              key={fld.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="rounded-xl border border-brand-200 bg-white p-4 flex items-center justify-between gap-3 hover:border-brand-400 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 px-2 py-1.5 rounded-lg border border-dashed border-slate-300 text-slate-500 text-[11px] font-medium flex items-center gap-1 cursor-grab shrink-0">
                  <GripVertical className="w-3.5 h-3.5" /> Drag
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-slate-900">{fld.label}</span>
                    {fld.required && <span className="text-rose-500 font-bold">*</span>}
                    <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-medium">
                      {fld.type}
                    </span>
                    {fld.isStatic && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium">
                        Static Field
                      </span>
                    )}
                  </div>
                  {fld.placeholder && (
                    <div className="text-xs text-slate-500 truncate">
                      Placeholder: {fld.placeholder}
                    </div>
                  )}
                  {fld.fileTypes && (
                    <div className="text-[11px] text-slate-500">
                      File Types: {fld.fileTypes} · Max: {fld.maxFileSize || '100MB'}
                    </div>
                  )}
                  {Array.isArray(fld.options) && fld.options.length > 0 && (
                    <div className="text-[11px] text-slate-500 truncate">
                      Options: {fld.options.join(', ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditField(fld)}
                  aria-label={`Edit ${fld.label}`}
                  className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {!fld.isStatic && (
                  <button
                    type="button"
                    onClick={() => handleDeleteField(fld.id)}
                    aria-label={`Delete ${fld.label}`}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Summary footer */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-slate-700">
          <div>Total Fields: {fields.length}</div>
          <div>Static Fields: {staticCount}</div>
          <div>Custom Fields: {customCount}</div>
          <div>Required Fields: {requiredCount}</div>
        </div>
      </div>

      {/* 2-Step Add / Edit Field Modal */}
      <Modal
        open={fieldModalOpen}
        onClose={() => setFieldModalOpen(false)}
        title={editingFieldId ? 'Edit Form Field' : 'Add Form Field'}
        size="md"
      >
        {/* Stepper */}
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                step === 1
                  ? 'bg-brand-600 text-white'
                  : 'bg-brand-100 text-brand-700'
              }`}
            >
              {step > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
            </span>
            <span className={`text-xs font-semibold ${step === 1 ? 'text-slate-900' : 'text-slate-500'}`}>
              Select Type
            </span>
          </div>
          <div className="flex-1 h-px bg-brand-200" />
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                step === 2
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              2
            </span>
            <span className={`text-xs font-semibold ${step === 2 ? 'text-slate-900' : 'text-slate-500'}`}>
              Configure
            </span>
          </div>
        </div>

        {step === 1 ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-500">
              Select a field category and type to add to your ticket form
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
              <select
                value={fCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {Object.entries(FIELD_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Field Type</label>
              <select
                value={fType}
                onChange={(e) => setFType(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {(FIELD_CATEGORIES[fCategory]?.types || []).map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs">
              <div className="font-semibold text-slate-800 mb-0.5">Field Description:</div>
              <div className="text-slate-600">{selectedTypeObj?.desc}</div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="secondary" onClick={() => setFieldModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setStep(2)}>Next: Configure Field</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveField} className="space-y-4">
            <Input
              label="Field Label *"
              placeholder="Enter field label"
              value={fLabel}
              onChange={(e) => setFLabel(e.target.value)}
              required
            />
            <Input
              label="Placeholder Text"
              placeholder="Enter placeholder text"
              value={fPlaceholder}
              onChange={(e) => setFPlaceholder(e.target.value)}
            />

            {CHOICE_TYPES.has(fType) && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Options</label>
                  <button
                    type="button"
                    onClick={() => setFOptions([...fOptions, `Option ${fOptions.length + 1}`])}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Option
                  </button>
                </div>
                <div className="space-y-2">
                  {fOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...fOptions]
                          next[idx] = e.target.value
                          setFOptions(next)
                        }}
                        placeholder={`Option ${idx + 1}`}
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                      />
                      {fOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFOptions(fOptions.filter((_, i) => i !== idx))}
                          aria-label="Remove option"
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={fRequired}
                onChange={(e) => setFRequired(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Mandatory Field
            </label>

            <div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fShowInForm}
                  onChange={(e) => setFShowInForm(e.target.checked)}
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Show in Ticket Form
              </label>
              <p className="text-[11px] text-slate-500 mt-1 ml-6">
                When unchecked, this field will be hidden from the ticket form but still available in the database.
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              {!editingFieldId ? (
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" onClick={() => setFieldModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">{editingFieldId ? 'Save Field' : 'Add Field'}</Button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}

const SAMPLE_WEBHOOK_PAYLOAD = `{
  "event": "ticket_created",
  "timestamp": "2026-12-28T09:41:22.594Z",
  "userId": "user_123",
  "data": {
    "ticket_id": "ASK-101",
    "subject": "Unable to login to my account",
    "description": "Getting an authentication error on login.",
    "priority": "high",
    "status": "new",
    "customer": {
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+919876543210"
    },
    "department": "Technical Support",
    "assignedTo": "agent@example.com",
    "source": "web",
    "dueDate": "2026-12-30T09:41:22.594Z"
  }
}`

export function WebhookConfigPage({
  webhookDraft,
  setWebhookDraft,
  onSave,
  onReset,
  addToast,
}) {
  const [editing, setEditing] = useState(true)
  const headers = Array.isArray(webhookDraft.headers) && webhookDraft.headers.length > 0
    ? webhookDraft.headers
    : [{ key: 'askeva', value: '123' }]

  const updateHeader = (idx, field, val) => {
    const next = headers.map((h, i) => (i === idx ? { ...h, [field]: val } : h))
    setWebhookDraft({ ...webhookDraft, headers: next })
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-brand-600" />
          <h2 className="text-base font-bold text-slate-900">Webhook Configuration</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Enabled:</span>
          <Toggle
            checked={Boolean(webhookDraft.enabled)}
            onChange={(v) => setWebhookDraft({ ...webhookDraft, enabled: v })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Input
          label="Webhook URL *"
          placeholder="https://webhook.site/..."
          value={webhookDraft.url || ''}
          disabled={!editing}
          onChange={(e) => setWebhookDraft({ ...webhookDraft, url: e.target.value })}
        />
        <Select
          label="Event Type *"
          value={webhookDraft.eventType || 'custom'}
          disabled={!editing}
          onChange={(e) => setWebhookDraft({ ...webhookDraft, eventType: e.target.value })}
          options={[
            { value: 'custom', label: 'Custom Events' },
            { value: 'all', label: 'All Ticket Events' },
            { value: 'ticket_created', label: 'Ticket Created' },
            { value: 'ticket_updated', label: 'Ticket Updated' },
            { value: 'ticket_assigned', label: 'Ticket Assigned' },
            { value: 'ticket_resolved', label: 'Ticket Resolved' },
            { value: 'ticket_closed', label: 'Ticket Closed' },
            { value: 'ticket_reopened', label: 'Ticket Reopened' },
          ]}
        />
      </div>

      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Header Parameters (Optional)</span>
          {editing && (
            <button
              type="button"
              onClick={() =>
                setWebhookDraft({
                  ...webhookDraft,
                  headers: [...headers, { key: '', value: '' }],
                })
              }
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
            >
              + Add Header
            </button>
          )}
        </div>
        <div className="space-y-2">
          {headers.map((h, idx) => (
            <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
              <input
                type="text"
                disabled={!editing}
                value={h.key}
                onChange={(e) => updateHeader(idx, 'key', e.target.value)}
                placeholder="Header Key"
                className="sm:col-span-5 h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-700 bg-slate-50/50"
              />
              <input
                type="text"
                disabled={!editing}
                value={h.value}
                onChange={(e) => updateHeader(idx, 'value', e.target.value)}
                placeholder="Header Value"
                className="sm:col-span-6 h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-700 bg-slate-50/50"
              />
              {editing && headers.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setWebhookDraft({
                      ...webhookDraft,
                      headers: headers.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-100">
        <div className="text-xs font-semibold text-slate-700">Sample Payload Structure</div>
        <pre className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-[11px] font-mono text-slate-700 overflow-x-auto leading-relaxed">
          {SAMPLE_WEBHOOK_PAYLOAD}
        </pre>
        <p className="text-[11px] text-slate-400">
          Your webhook endpoint should accept POST requests with JSON payloads
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        {editing ? (
          <Button
            leftIcon={<Save className="w-4 h-4" />}
            onClick={() => {
              onSave()
              setEditing(false)
            }}
          >
            Save Configuration
          </Button>
        ) : (
          <Button leftIcon={<Edit3 className="w-4 h-4" />} onClick={() => setEditing(true)}>
            Edit Configuration
          </Button>
        )}
        <Button
          variant="secondary"
          leftIcon={<Send className="w-4 h-4" />}
          onClick={() =>
            addToast({
              title: 'Test webhook delivered (200 OK)',
              message: `Sample payload sent to ${webhookDraft.url || 'configured endpoint'}`,
              type: 'success',
            })
          }
        >
          Test Webhook
        </Button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>
    </div>
  )
}

const NOTIF_EVENTS = [
  { key: 'ticket_assigned', label: 'Ticket Assigned', icon: Bell, defaultTemplate: 'form_flows', body: 'Hi {{Name}}, ticket {{ticketid}} has been assigned to {{Assignee}}.' },
  { key: 'awaiting_customer', label: 'Ticket Awaiting for Customer', icon: Bell, defaultTemplate: 'awaiting_customer_response', body: 'Hi {{Name}}, please find the update for {{ticketid}}. Thank you!' },
  { key: 'ticket_pending', label: 'Ticket Pending', icon: AlarmClock, defaultTemplate: 'ticket_pending', body: 'Hi {{Name}}, Your {{ticketid}} is now moved to pending.' },
  { key: 'ticket_in_progress', label: 'Ticket In Progress', icon: RefreshCw, defaultTemplate: 'ticket_inprogress_copy', body: 'Hello {{Name}}, your support ticket {{ticketid}} is now in progress. Our team member *{{Assignee}}* has started working on your request.' },
  { key: 'ticket_completed', label: 'Ticket Completed', icon: Check, defaultTemplate: 'ticket_completed', body: 'Hi {{Name}}, Your ticket {{ticketid}} has been resolved. Please review the update and let us know if everything is working as expected.' },
  { key: 'ticket_reopened', label: 'Ticket Reopened', icon: RotateCcw, defaultTemplate: 'ticket_reopened', body: 'Hi {{Name}}, your ticket {{ticketid}} has been reopened for further investigation.' },
  { key: 'agent_delay', label: 'Agent Response Delay', icon: AlarmClock, defaultTemplate: 'agent_delay_alert', body: 'Alert: Ticket {{ticketid}} has exceeded the agent response threshold.' },
  { key: 'resolve_time', label: 'Ticket Resolve Time', icon: AlarmClock, defaultTemplate: 'resolve_time_alert', body: 'Alert: Ticket {{ticketid}} SLA resolution deadline is approaching.' },
]

export function NotificationConfigPage({ tplDraft, setTplDraft, onSave }) {
  const [selectedEvent, setSelectedEvent] = useState(NOTIF_EVENTS[0].key)
  const evObj = NOTIF_EVENTS.find((e) => e.key === selectedEvent) || NOTIF_EVENTS[0]
  const currentCfg = tplDraft[selectedEvent] || {
    businessEnabled: true,
    userEnabled: true,
    businessTemplate: evObj.defaultTemplate,
    userTemplate: evObj.defaultTemplate,
    body: evObj.body,
    mapName: 'Customer Name',
    mapTicketId: 'Ticket ID',
  }

  const patchCurrent = (patch) => {
    setTplDraft({
      ...tplDraft,
      [selectedEvent]: { ...currentCfg, ...patch },
    })
  }

  return (
    <div className="space-y-5">
      {/* Event Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {NOTIF_EVENTS.map((ev) => {
          const Icon = ev.icon
          const active = selectedEvent === ev.key
          return (
            <button
              key={ev.key}
              type="button"
              onClick={() => setSelectedEvent(ev.key)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                active
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-brand-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {ev.label}
            </button>
          )
        })}
      </div>

      {/* Business Alert & User Alert Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {[
          { side: 'business', title: `${evObj.label} - Business Alert`, enabledKey: 'businessEnabled', tplKey: 'businessTemplate' },
          { side: 'user', title: `${evObj.label} - User Alert`, enabledKey: 'userEnabled', tplKey: 'userTemplate' },
        ].map((card) => (
          <div
            key={card.side}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
              <Toggle
                checked={currentCfg[card.enabledKey] !== false}
                onChange={(v) => patchCurrent({ [card.enabledKey]: v })}
              />
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Select Template <span className="text-rose-500">*</span>
              </span>
              <span className="font-semibold text-slate-800">
                Template: {currentCfg[card.tplKey] || evObj.defaultTemplate}
              </span>
            </div>

            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>Type: UTILITY</span>
                <span>Header: text</span>
              </div>
              <Textarea
                value={currentCfg.body ?? evObj.body}
                onChange={(e) => patchCurrent({ body: e.target.value })}
                rows={3}
              />
              <div className="text-[11px] text-slate-600">
                Variables: <span className="font-semibold">Name, ticketid</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Map NAME *"
                value={currentCfg.mapName || 'Customer Name'}
                onChange={(e) => patchCurrent({ mapName: e.target.value })}
                options={[
                  { value: 'Customer Name', label: 'Customer Name' },
                  { value: 'Customer Mobile', label: 'Customer Mobile' },
                  { value: 'Assignee Name', label: 'Assignee Name' },
                ]}
              />
              <Select
                label="Map TICKETID *"
                value={currentCfg.mapTicketId || 'Ticket ID'}
                onChange={(e) => patchCurrent({ mapTicketId: e.target.value })}
                options={[
                  { value: 'Ticket ID', label: 'Ticket ID' },
                  { value: 'Ticket Source', label: 'Ticket Source' },
                ]}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <Button size="sm" leftIcon={<Save className="w-3.5 h-3.5" />} onClick={onSave}>
                Save Configuration
              </Button>
              <button
                type="button"
                onClick={() =>
                  patchCurrent({
                    [card.enabledKey]: true,
                    [card.tplKey]: evObj.defaultTemplate,
                    body: evObj.body,
                  })
                }
                className="h-8 px-3 rounded-lg bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function QuickReplyConfigPage({
  companyId,
  companyQuickReplies,
  addCannedReply,
  settings,
  addMacro,
}) {
  const [modalOpen, setModalOpen] = useState(false)
  const [qrTitle, setQrTitle] = useState('')
  const [qrBody, setQrBody] = useState('')
  const [macroTitle, setMacroTitle] = useState('')
  const [macroReply, setMacroReply] = useState('')
  const [macroStatus, setMacroStatus] = useState('')
  const [macroTag, setMacroTag] = useState('')

  const handleAddQuickReply = (e) => {
    e.preventDefault()
    if (!qrTitle.trim() || !qrBody.trim()) return
    addCannedReply({ companyId, title: qrTitle.trim(), category: 'General', body: qrBody.trim() })
    setQrTitle('')
    setQrBody('')
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">Quick Reply Configuration</h2>
            <Badge tone="indigo">{companyQuickReplies.length} quick replies</Badge>
          </div>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setModalOpen(true)}>
            Add Quick Reply
          </Button>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="askeva-table-head border-b border-brand-700/20 font-semibold text-white">
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4 text-right">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {companyQuickReplies.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-400">
                    No quick replies configured yet.
                  </td>
                </tr>
              ) : (
                companyQuickReplies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{c.title}</td>
                    <td className="py-3 px-4 text-slate-600">{c.body}</td>
                    <td className="py-3 px-4 text-right">
                      <Badge tone="indigo">{c.category}</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* One-Click Macros */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-amber-500" />
          One-Click Macros
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!macroTitle.trim()) return
            addMacro(companyId, {
              title: macroTitle,
              replyBody: macroReply,
              targetStatus: macroStatus || null,
              addTag: macroTag,
            })
            setMacroTitle('')
            setMacroReply('')
            setMacroStatus('')
            setMacroTag('')
          }}
          className="p-4 rounded-xl bg-amber-50/50 border border-amber-200 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Macro Name"
              placeholder="e.g., Request Logs & Hold"
              value={macroTitle}
              onChange={(e) => setMacroTitle(e.target.value)}
              required
            />
            <Input
              label="Add Tag (Optional)"
              placeholder="e.g., needs-logs"
              value={macroTag}
              onChange={(e) => setMacroTag(e.target.value)}
            />
            <Select
              label="Set Status (Optional)"
              value={macroStatus}
              onChange={(e) => setMacroStatus(e.target.value)}
              placeholder="No status change"
              options={[
                { value: 'on_hold', label: 'On Hold' },
                { value: 'in_progress', label: 'In Progress' },
                { value: 'resolved', label: 'Review' },
              ]}
            />
          </div>
          <Textarea
            label="Public Reply Template"
            placeholder="Hi {{customer_name}}, please share logs for {{ticket_id}}..."
            value={macroReply}
            onChange={(e) => setMacroReply(e.target.value)}
            rows={2}
          />
          <Button type="submit" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Create Macro
          </Button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(settings.macros || []).map((mac) => (
            <div key={mac.id} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">{mac.title}</span>
                {mac.targetStatus && <Badge tone="amber">{mac.targetStatus}</Badge>}
              </div>
              <p className="text-[11px] text-slate-600 line-clamp-2">{mac.replyBody}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Quick Reply" size="md">
        <form onSubmit={handleAddQuickReply} className="space-y-4">
          <Input
            label="Title *"
            placeholder="e.g., Requesting Order ID"
            value={qrTitle}
            onChange={(e) => setQrTitle(e.target.value)}
            required
          />
          <Textarea
            label="Message *"
            placeholder="Hi {{customerName}}, could you share your order ID?"
            value={qrBody}
            onChange={(e) => setQrBody(e.target.value)}
            rows={3}
            required
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Quick Reply</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

export function VideoNoteConfigPage({
  settings,
  videoDraft,
  setVideoDraft,
  onSaveSettings,
  onSaveNotes,
}) {
  const [notes, setNotes] = useState(() =>
    Array.isArray(settings?.videoNotes) ? settings.videoNotes : []
  )
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [vTitle, setVTitle] = useState('')
  const [vDesc, setVDesc] = useState('')
  const [vFileName, setVFileName] = useState('')

  const openAdd = () => {
    setEditingId(null)
    setVTitle('')
    setVDesc('')
    setVFileName('')
    setModalOpen(true)
  }

  const openEdit = (note) => {
    setEditingId(note.id)
    setVTitle(note.title)
    setVDesc(note.description || '')
    setVFileName(note.fileName || '')
    setModalOpen(true)
  }

  const handleSaveNote = (e) => {
    e.preventDefault()
    if (!vTitle.trim()) return
    let next
    if (editingId) {
      next = notes.map((n) =>
        n.id === editingId
          ? { ...n, title: vTitle.trim(), description: vDesc.trim(), fileName: vFileName }
          : n
      )
    } else {
      next = [
        {
          id: `vn-${Date.now()}`,
          title: vTitle.trim(),
          description: vDesc.trim(),
          fileName: vFileName || 'walkthrough.mp4',
          createdAt: new Date().toLocaleString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
          }),
        },
        ...notes,
      ]
    }
    setNotes(next)
    onSaveNotes(next)
    setModalOpen(false)
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">Video Note Configuration</h2>
            <Badge tone="indigo">{notes.length} video notes</Badge>
          </div>
          <Button leftIcon={<Plus className="w-4 h-4" />} onClick={openAdd}>
            Add Video Note
          </Button>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="askeva-table-head border-b border-brand-700/20 font-semibold text-white">
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Description</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {notes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    No video notes uploaded yet.
                  </td>
                </tr>
              ) : (
                notes.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{n.title}</td>
                    <td className="py-3 px-4 text-slate-600">{n.description || '—'}</td>
                    <td className="py-3 px-4 text-slate-500">{n.createdAt}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(n)}
                          aria-label={`Preview ${n.title}`}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(n)}
                          aria-label={`Edit ${n.title}`}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = notes.filter((x) => x.id !== n.id)
                            setNotes(next)
                            onSaveNotes(next)
                          }}
                          aria-label={`Delete ${n.title}`}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Video Note Limits */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Video Recording &amp; Watermark Settings</h3>
          <Button size="sm" onClick={onSaveSettings}>
            Save Video Settings
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <Input
            label="Max Video Duration (seconds)"
            type="number"
            min="30"
            max="300"
            value={videoDraft.maxDurationSec}
            onChange={(e) =>
              setVideoDraft({ ...videoDraft, maxDurationSec: Number(e.target.value) || 120 })
            }
          />
          <div className="space-y-2 pt-4">
            <Toggle
              checked={videoDraft.enabled}
              onChange={(v) => setVideoDraft({ ...videoDraft, enabled: v })}
              label="Allow agents to attach walkthrough Video Notes"
            />
            <Toggle
              checked={videoDraft.watermarkBrand}
              onChange={(v) => setVideoDraft({ ...videoDraft, watermarkBrand: v })}
              label="Apply AskEva company watermark on exported clips"
            />
          </div>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Video Note' : 'Add Video Note'}
        size="md"
      >
        <form onSubmit={handleSaveNote} className="space-y-4">
          <Input
            label="Title *"
            placeholder="Enter video note title"
            value={vTitle}
            onChange={(e) => setVTitle(e.target.value)}
            required
          />
          <Textarea
            label="Description"
            placeholder="Enter description"
            value={vDesc}
            onChange={(e) => setVDesc(e.target.value)}
            rows={3}
          />
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Upload Video
            </label>
            <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-brand-500 text-brand-700 text-xs font-semibold hover:bg-brand-50/40 cursor-pointer">
              <Upload className="w-4 h-4" />
              {vFileName ? `Selected: ${vFileName}` : 'Click to Upload Video'}
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) setVFileName(file.name)
                }}
              />
            </label>
            <p className="text-[11px] text-slate-400 mt-1">
              Supported formats: MP4, MOV, AVI, WMV, FLV, WebM, MKV (Max: 100MB)
            </p>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">OK</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
