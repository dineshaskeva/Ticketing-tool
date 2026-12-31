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
import { Badge, Button, Input, Modal, Select, Textarea, Toggle } from '@/components/elements'
import {
  getDefaultFormFields,
  getFormFieldCategories,
  getSampleWebhookPayload,
} from '@/utils/entities/settingsUtils'

const FIELD_CATEGORIES = getFormFieldCategories()

const CHOICE_TYPES = new Set(['single_choice', 'multiple_choice', 'dropdown', 'select'])

const DEFAULT_FORM_FIELDS = getDefaultFormFields()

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
    <div className="stack-xl">
      {/* Main Form Configuration Card */}
      <div className="stack-lg rounded-4-border-80 p-6-bg-surface-shadow">
        <div className="row between gap-3 wrap">
          <div>
            <h2 className="text-xl bold text-strong-2">Ticketing Form Configuration</h2>
            <p className="text-small text-muted mt-0-5">
              Configure the fields for your ticket creation form
            </p>
          </div>
          <div className="row gap-2-5">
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
            <Button leftIcon={<Plus className="icon-md" />} onClick={openAddField}>
              Add Field
            </Button>
          </div>
        </div>

        <p className="text-small text-secondary">
          Drag and drop to reorder fields. Changes are saved automatically.
        </p>

        <div className="grid-1 gap-4 two-column-grid">
          {fields.map((fld, idx) => (
            <div
              key={fld.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className="row between gap-3 p-4 rounded-3 ticket-settings-subpages-drag-card"
            >
              <div className="row-top gap-3 can-shrink">
                <div className="row text-11px text-muted mt-0-5 medium ticket-settings-subpages-drag-panel">
                  <GripVertical className="icon-sm" /> Drag
                </div>
                <div className="stack-tight can-shrink">
                  <div className="wrap-row-sm">
                    <span className="card-title-soft">{fld.label}</span>
                    {fld.required && <span className="bold required-mark">*</span>}
                    <span className="text-11px medium bg-sky-50-sky-700 p-0-5x2 rounded-1 ticket-settings-subpages-type-label">
                      {fld.type}
                    </span>
                    {fld.isStatic && (
                      <span className="text-11px medium text-success-700 bg-success-50 p-0-5x2 ticket-settings-subpages-static-field-label">
                        Static Field
                      </span>
                    )}
                  </div>
                  {fld.placeholder && (
                    <div className="clip-muted text-small">
                      Placeholder: {fld.placeholder}
                    </div>
                  )}
                  {fld.fileTypes && (
                    <div className="text-11px text-muted">
                      File Types: {fld.fileTypes} · Max: {fld.maxFileSize || '100MB'}
                    </div>
                  )}
                  {Array.isArray(fld.options) && fld.options.length > 0 && (
                    <div className="clip-muted text-11px">
                      Options: {fld.options.join(', ')}
                    </div>
                  )}
                </div>
              </div>

              <div className="row gap-1-5 keep-size">
                <button
                  type="button"
                  onClick={() => openEditField(fld)}
                  aria-label={`Edit ${fld.label}`}
                  className="p-1-5-rounded-2 clickable text-sky-600 ticket-settings-subpages-open-edit-field-button"
                >
                  <Edit3 className="icon-md" />
                </button>
                {!fld.isStatic && (
                  <button
                    type="button"
                    onClick={() => handleDeleteField(fld.id)}
                    aria-label={`Delete ${fld.label}`}
                    className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable"
                  >
                    <Trash2 className="icon-md" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Summary footer */}
        <div className="half-grid text-small text-semibold pt-4 text-body-2 ticket-settings-subpages-total-fields-grid">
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
        <div className="row gap-3 border-bottom-light pb-4 mb-4">
          <div className="row gap-2">
            <span
              className={`ticket-settings-subpages-label-2 ${
                step === 1
                  ? 'fill-primary'
                  : 'tone-primary'
              }`}
            >
              {step > 1 ? <Check className="icon-sm" /> : '1'}
            </span>
            <span className={`text-small-semibold ${step === 1 ? 'text-strong' : 'text-muted'}`}>
              Select Type
            </span>
          </div>
          <div className="fill-space ticket-settings-subpages-block" />
          <div className="row gap-2">
            <span
              className={`ticket-settings-subpages-label-2 ${
                step === 2
                  ? 'fill-primary'
                  : 'ticket-settings-subpages-label-not-step'
              }`}
            >
              2
            </span>
            <span className={`text-small-semibold ${step === 2 ? 'text-strong' : 'text-muted'}`}>
              Configure
            </span>
          </div>
        </div>

        {step === 1 ? (
          <div className="stack-md">
            <p className="text-small text-muted">
              Select a field category and type to add to your ticket form
            </p>
            <div>
              <label className="text-small block text-semibold mb-1-5-body">Category</label>
              <select
                value={fCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="input full-width"
              >
                {Object.entries(FIELD_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-small block text-semibold mb-1-5-body">Field Type</label>
              <select
                value={fType}
                onChange={(e) => setFType(e.target.value)}
                className="input full-width"
              >
                {(FIELD_CATEGORIES[fCategory]?.types || []).map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-small rounded-3-border p-3-5 bg-surface-muted">
              <div className="text-semibold-title ticket-settings-subpages-field-description-text">Field Description:</div>
              <div className="text-secondary">{selectedTypeObj?.desc}</div>
            </div>

            <div className="row justify-end pt-2-border-top-light gap-2">
              <Button variant="secondary" onClick={() => setFieldModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setStep(2)}>Next: Configure Field</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveField} className="stack-md">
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
              <div className="stack-sm-tight">
                <div className="row between">
                  <label className="text-small text-semibold text-body-2">Options</label>
                  <button
                    type="button"
                    onClick={() => setFOptions([...fOptions, `Option ${fOptions.length + 1}`])}
                    className="inline-row text-small text-semibold clickable text-body-2 ticket-settings-subpages-foptions-button"
                  >
                    <Plus className="icon-sm" /> Add Option
                  </button>
                </div>
                <div className="stack-xs">
                  {fOptions.map((opt, idx) => (
                    <div key={idx} className="row gap-2">
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const next = [...fOptions]
                          next[idx] = e.target.value
                          setFOptions(next)
                        }}
                        placeholder={`Option ${idx + 1}`}
                        className="input input-sm fill-space"
                      />
                      {fOptions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setFOptions(fOptions.filter((_, i) => i !== idx))}
                          aria-label="Remove option"
                          className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable"
                        >
                          <Trash2 className="icon-md" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <label className="row text-small medium clickable text-body-2 ticket-settings-subpages-mandatory-field-label">
              <input
                type="checkbox"
                checked={fRequired}
                onChange={(e) => setFRequired(e.target.checked)}
                className="text-primary border-gray-300 rounded-1"
              />
              Mandatory Field
            </label>

            <div>
              <label className="row text-small medium clickable text-body-2 ticket-settings-subpages-mandatory-field-label">
                <input
                  type="checkbox"
                  checked={fShowInForm}
                  onChange={(e) => setFShowInForm(e.target.checked)}
                  className="text-primary border-gray-300 rounded-1"
                />
                Show in Ticket Form
              </label>
              <p className="text-11px text-muted mt-1 ticket-settings-subpages-when-unchecked-field-text">
                When unchecked, this field will be hidden from the ticket form but still available in the database.
              </p>
            </div>

            <div className="row between pt-3-border-top-light">
              {!editingFieldId ? (
                <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                  Back
                </Button>
              ) : (
                <span />
              )}
              <div className="row gap-2">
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

const SAMPLE_WEBHOOK_PAYLOAD = getSampleWebhookPayload()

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
    <div className="stack-xl rounded-4-border-80 p-6-bg-surface-shadow">
      <div className="row between gap-4">
        <div className="row gap-2-5">
          <Globe className="icon-lg text-primary" />
          <h2 className="text-large bold text-strong-2">Webhook Configuration</h2>
        </div>
        <div className="row gap-2">
          <span className="text-small medium text-secondary">Enabled:</span>
          <Toggle
            checked={Boolean(webhookDraft.enabled)}
            onChange={(v) => setWebhookDraft({ ...webhookDraft, enabled: v })}
          />
        </div>
      </div>

      <div className="grid-1 gap-4 two-column-grid">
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

      <div className="stack-sm-tight pt-2-border-top-light">
        <div className="row between">
          <span className="text-small text-semibold text-body-2">Header Parameters (Optional)</span>
          {editing && (
            <button
              type="button"
              onClick={() =>
                setWebhookDraft({
                  ...webhookDraft,
                  headers: [...headers, { key: '', value: '' }],
                })
              }
              className="text-small text-primary hover-primary-dark text-semibold clickable"
            >
              + Add Header
            </button>
          )}
        </div>
        <div className="stack-xs">
          {headers.map((h, idx) => (
            <div key={idx} className="grid-1 gap-2 align-center ticket-settings-subpages-grid">
              <input
                type="text"
                disabled={!editing}
                value={h.key}
                onChange={(e) => updateHeader(idx, 'key', e.target.value)}
                placeholder="Header Key"
                className="input input-sm ticket-settings-subpages-header-key-input"
              />
              <input
                type="text"
                disabled={!editing}
                value={h.value}
                onChange={(e) => updateHeader(idx, 'value', e.target.value)}
                placeholder="Header Value"
                className="input input-sm ticket-settings-subpages-header-value-input"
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
                  className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable ticket-settings-subpages-webhook-draft-button-2"
                >
                  <Trash2 className="icon-md" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="stack-xs pt-2-border-top-light">
        <div className="text-small text-semibold text-body-2">Sample Payload Structure</div>
        <pre className="text-11px rounded-3-border p-4-bg-surface-muted leading-1-625 table-scroll ticket-settings-subpages-sample-webhook-payload-code">
          {SAMPLE_WEBHOOK_PAYLOAD}
        </pre>
        <p className="text-tiny-faint">
          Your webhook endpoint should accept POST requests with JSON payloads
        </p>
      </div>

      <div className="row wrap-gap-2-5 pt-2">
        {editing ? (
          <Button
            leftIcon={<Save className="icon-md" />}
            onClick={() => {
              onSave()
              setEditing(false)
            }}
          >
            Save Configuration
          </Button>
        ) : (
          <Button leftIcon={<Edit3 className="icon-md" />} onClick={() => setEditing(true)}>
            Edit Configuration
          </Button>
        )}
        <Button
          variant="secondary"
          leftIcon={<Send className="icon-md" />}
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
          className="btn btn-danger-outline btn-sm"
        >
          <RotateCcw className="icon-sm" /> Reset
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
    <div className="stack-lg">
      {/* Event Pills */}
      <div className="row wrap-gap-2">
        {NOTIF_EVENTS.map((ev) => {
          const Icon = ev.icon
          const active = selectedEvent === ev.key
          return (
            <button
              key={ev.key}
              type="button"
              onClick={() => setSelectedEvent(ev.key)}
              className={`ticket-settings-subpages-selected-event-button ${
                active
                  ? 'ticket-settings-subpages-selected-event-button-active'
                  : 'ticket-settings-subpages-selected-event-button-inactive'
              }`}
            >
              <Icon className="icon-sm" />
              {ev.label}
            </button>
          )
        })}
      </div>

      {/* Business Alert & User Alert Side-by-Side */}
      <div className="grid-1 gap-5 ticket-settings-subpages-grid-2">
        {[
          { side: 'business', title: `${evObj.label} - Business Alert`, enabledKey: 'businessEnabled', tplKey: 'businessTemplate' },
          { side: 'user', title: `${evObj.label} - User Alert`, enabledKey: 'userEnabled', tplKey: 'userTemplate' },
        ].map((card) => (
          <div
            key={card.side}
            className="stack-md p-5-bg-surface-shadow rounded-4-border-80"
          >
            <div className="row between gap-3">
              <h3 className="text-body bold text-strong-2">{card.title}</h3>
              <Toggle
                checked={currentCfg[card.enabledKey] !== false}
                onChange={(v) => patchCurrent({ [card.enabledKey]: v })}
              />
            </div>

            <div className="row text-small between">
              <span className="text-semibold text-body-2">
                Select Template <span className="required-mark">*</span>
              </span>
              <span className="text-semibold-title">
                Template: {currentCfg[card.tplKey] || evObj.defaultTemplate}
              </span>
            </div>

            <div className="stack-xs p-4 rounded-3 ticket-settings-subpages-type-utility-panel">
              <div className="row text-11px between text-semibold text-secondary">
                <span>Type: UTILITY</span>
                <span>Header: text</span>
              </div>
              <Textarea
                value={currentCfg.body ?? evObj.body}
                onChange={(e) => patchCurrent({ body: e.target.value })}
                rows={3}
              />
              <div className="text-11px text-secondary">
                Variables: <span className="text-semibold">Name, ticketid</span>
              </div>
            </div>

            <div className="grid-1 gap-3 form-grid">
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

            <div className="row justify-end pt-2-border-top-light gap-2">
              <Button size="sm" leftIcon={<Save className="icon-sm" />} onClick={onSave}>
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
                className="btn btn-danger btn-sm"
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
    <div className="stack-xl">
      <div className="card">
        <div className="row between gap-3">
          <div className="row gap-2-5">
            <h2 className="text-large bold text-strong-2">Quick Reply Configuration</h2>
            <Badge tone="indigo">{companyQuickReplies.length} quick replies</Badge>
          </div>
          <Button leftIcon={<Plus className="icon-md" />} onClick={() => setModalOpen(true)}>
            Add Quick Reply
          </Button>
        </div>

        <div className="rounded-3-border table-scroll">
          <table className="text-small data-table">
            <thead>
              <tr className="ticket-settings-subpages-title-table-row askeva-table-head">
                <th className="data-cell-compact">Title</th>
                <th className="data-cell-compact">Message</th>
                <th className="text-right data-cell-compact">Category</th>
              </tr>
            </thead>
            <tbody className="divided-list">
              {companyQuickReplies.length === 0 ? (
                <tr>
                  <td colSpan={3} className="text-faint pt-8-pb-8 text-center">
                    No quick replies configured yet.
                  </td>
                </tr>
              ) : (
                companyQuickReplies.map((c) => (
                  <tr key={c.id} className="hover-bg-surface-muted-70">
                    <td className="text-semibold text-strong-2 data-cell-compact">{c.title}</td>
                    <td className="text-secondary data-cell-compact">{c.body}</td>
                    <td className="text-right data-cell-compact">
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
      <div className="card">
        <h3 className="row text-body gap-1-5 bold text-strong-2">
          <Zap className="icon-md text-warning" />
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
          className="stack-sm p-4 rounded-3 ticket-settings-subpages-create-macro-form"
        >
          <div className="grid-1 gap-3 three-column-grid-tight">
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
          <Button type="submit" size="sm" leftIcon={<Plus className="icon-sm" />}>
            Create Macro
          </Button>
        </form>

        <div className="grid-1 gap-3 card-grid-tight">
          {(settings.macros || []).map((mac) => (
            <div key={mac.id} className="stack-tight rounded-3-border p-3-5-bg-surface">
              <div className="row between gap-2">
                <span className="text-small text-semibold text-strong-2">{mac.title}</span>
                {mac.targetStatus && <Badge tone="amber">{mac.targetStatus}</Badge>}
              </div>
              <p className="text-11px overflow-hidden text-secondary ticket-settings-subpages-reply-body-text">{mac.replyBody}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Quick Reply" size="md">
        <form onSubmit={handleAddQuickReply} className="stack-md">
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
          <div className="justify-end flex-gap-2 pt-2-border-top-light">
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
    <div className="stack-xl">
      <div className="card">
        <div className="row between gap-3">
          <div className="row gap-2-5">
            <h2 className="text-large bold text-strong-2">Video Note Configuration</h2>
            <Badge tone="indigo">{notes.length} video notes</Badge>
          </div>
          <Button leftIcon={<Plus className="icon-md" />} onClick={openAdd}>
            Add Video Note
          </Button>
        </div>

        <div className="rounded-3-border table-scroll">
          <table className="text-small data-table">
            <thead>
              <tr className="ticket-settings-subpages-title-table-row askeva-table-head">
                <th className="data-cell-compact">Title</th>
                <th className="data-cell-compact">Description</th>
                <th className="data-cell-compact">Created</th>
                <th className="text-right data-cell-compact">Actions</th>
              </tr>
            </thead>
            <tbody className="divided-list">
              {notes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-faint pt-8-pb-8 text-center">
                    No video notes uploaded yet.
                  </td>
                </tr>
              ) : (
                notes.map((n) => (
                  <tr key={n.id} className="hover-bg-surface-muted-70">
                    <td className="text-semibold text-strong-2 data-cell-compact">{n.title}</td>
                    <td className="text-secondary data-cell-compact">{n.description || '—'}</td>
                    <td className="text-muted data-cell-compact">{n.createdAt}</td>
                    <td className="text-right data-cell-compact">
                      <div className="inline-row gap-1-5">
                        <button
                          type="button"
                          onClick={() => openEdit(n)}
                          aria-label={`Preview ${n.title}`}
                          className="p-1-5-rounded-2 text-secondary clickable hover-bg-surface-muted border"
                        >
                          <Play className="icon-sm" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(n)}
                          aria-label={`Edit ${n.title}`}
                          className="p-1-5-rounded-2 text-secondary clickable hover-bg-surface-muted border"
                        >
                          <Edit3 className="icon-sm" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = notes.filter((x) => x.id !== n.id)
                            setNotes(next)
                            onSaveNotes(next)
                          }}
                          aria-label={`Delete ${n.title}`}
                          className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable ticket-settings-subpages-button"
                        >
                          <Trash2 className="icon-sm" />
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
      <div className="card">
        <div className="row between">
          <h3 className="text-body bold text-strong-2">Video Recording &amp; Watermark Settings</h3>
          <Button size="sm" onClick={onSaveSettings}>
            Save Video Settings
          </Button>
        </div>
        <div className="grid-1 gap-4 align-center ticket-settings-subpages-grid-3">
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
          <div className="stack-xs pt-4">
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
        <form onSubmit={handleSaveNote} className="stack-md">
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
            <label className="text-small block text-semibold mb-1-5-body">
              Upload Video
            </label>
            <label className="row text-small text-semibold hover-bg-primary-50-40 clickable ticket-settings-subpages-field-label">
              <Upload className="icon-md" />
              {vFileName ? `Selected: ${vFileName}` : 'Click to Upload Video'}
              <input
                type="file"
                accept="video/*"
                className="is-hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) setVFileName(file.name)
                }}
              />
            </label>
            <p className="text-tiny-faint mt-1">
              Supported formats: MP4, MOV, AVI, WMV, FLV, WebM, MKV (Max: 100MB)
            </p>
          </div>
          <div className="justify-end flex-gap-2 pt-2-border-top-light">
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
