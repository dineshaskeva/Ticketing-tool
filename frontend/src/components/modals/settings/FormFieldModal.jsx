import { Button, Checkbox, Form, Input, Modal, Select } from '@/components/elements'
import { Check, Plus, Trash2 } from 'lucide-react'
import { getFormFieldCategories } from '@/utils/entities/settingsUtils'

const FIELD_CATEGORIES = getFormFieldCategories()

export function FormFieldModal({
  fieldModalOpen,
  setFieldModalOpen,
  editingFieldId,
  step,
  setStep,
  fCategory,
  fType,
  setFType,
  fLabel,
  setFLabel,
  fPlaceholder,
  setFPlaceholder,
  fOptions,
  setFOptions,
  fRequired,
  setFRequired,
  fShowInForm,
  setFShowInForm,
  handleCategoryChange,
  handleSaveField,
  selectedTypeObj,
  CHOICE_TYPES,
}) {
  return (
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
            <Select
              bare
              value={fCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="full-width"
            >
              {Object.entries(FIELD_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-small block text-semibold mb-1-5-body">Field Type</label>
            <Select
              bare
              value={fType}
              onChange={(e) => setFType(e.target.value)}
              className="full-width"
            >
              {(FIELD_CATEGORIES[fCategory]?.types || []).map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </Select>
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
        <Form onSubmit={handleSaveField} className="stack-md">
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
                <Button
                  variant="plain"
                  onClick={() => setFOptions([...fOptions, `Option ${fOptions.length + 1}`])}
                  className="inline-row text-small text-semibold clickable text-body-2 ticket-settings-subpages-foptions-button"
                >
                  <Plus className="icon-sm" /> Add Option
                </Button>
              </div>
              <div className="stack-xs">
                {fOptions.map((opt, idx) => (
                  <div key={idx} className="row gap-2">
                    <Input
                      bare
                      size="small"
                      value={opt}
                      onChange={(e) => {
                        const next = [...fOptions]
                        next[idx] = e.target.value
                        setFOptions(next)
                      }}
                      placeholder={`Option ${idx + 1}`}
                      className="fill-space"
                    />
                    {fOptions.length > 1 && (
                      <Button
                        variant="plain"
                        onClick={() => setFOptions(fOptions.filter((_, i) => i !== idx))}
                        aria-label="Remove option"
                        className="p-1-5-rounded-2 hover-bg-danger-50 required-mark clickable"
                      >
                        <Trash2 className="icon-md" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <Checkbox
            className="text-small medium text-body-2 ticket-settings-subpages-mandatory-field-label"
            checked={fRequired}
            onChange={setFRequired}
          >
            Mandatory Field
          </Checkbox>

          <div>
            <Checkbox
              className="text-small medium text-body-2 ticket-settings-subpages-mandatory-field-label"
              checked={fShowInForm}
              onChange={setFShowInForm}
            >
              Show in Ticket Form
            </Checkbox>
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
        </Form>
      )}
    </Modal>
  )
}
