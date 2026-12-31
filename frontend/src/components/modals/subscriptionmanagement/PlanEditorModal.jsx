import { useEffect, useRef, useState } from 'react'
import { Button, Checkbox, Form, FormSection, Input, Modal, NumberInput, Select, Tabs } from '@/components/elements'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import {
  createPlanForm,
  getPlanIntegrations,
  PLAN_LIMIT_FIELDS,
  PLAN_PRICE_FIELDS,
  PLAN_STATUS_OPTIONS,
  planFormToPayload,
  validatePlanForm,
} from '@/utils/entities/planUtils'
import { getCoreModules, getModuleGroups } from '@/utils/entities/subscriptionUtils'
import { formatINR } from '@/utils/helpers/formatters'

const ALL_MODULES = getDefaultTicketingModules()
const CORE_MODULES = getCoreModules()
const MODULE_GROUPS = getModuleGroups()
const INTEGRATIONS = getPlanIntegrations()
const STEPS = ['basics', 'limits', 'modules', 'integrations']

function CheckboxGroup({ title, options, selected, onToggle }) {
  return (
    <div role="group" aria-label={title} className="stack-sm-tight p-4 rounded-3 subscription-plans-title-panel">
      <div className="text-11px text-muted bold caps">{title}</div>
      <div className="grid-1 gap-2-5 subscription-plans-option-grid">
        {options.map(({ value, label }) => (
          <Checkbox key={value} checked={selected.includes(value)} onChange={() => onToggle(value)} label={label} />
        ))}
      </div>
    </div>
  )
}

function SummaryItem({ label, children }) {
  return (
    <div className="can-shrink">
      <dt className="text-small text-muted">{label}</dt>
      <dd className="text-body medium text-title subscription-plans-summary-value">{children}</dd>
    </div>
  )
}

function PlanSummary({ form }) {
  const integrationNames = INTEGRATIONS.filter((i) => form.enabledIntegrations.includes(i.id)).map((i) => i.name)
  return (
    <FormSection title="Plan Summary" columns={false}>
      <dl className="stack-md">
        <div className="grid-1 gap-4 subscription-plans-summary-grid">
          <SummaryItem label="Plan Name">{form.name.trim() || '—'}</SummaryItem>
          <SummaryItem label="Plan Status">
            {PLAN_STATUS_OPTIONS.find((o) => o.value === form.status)?.label || '—'}
          </SummaryItem>
          <SummaryItem label="Tagline / Description">{form.tagline.trim() || '—'}</SummaryItem>
          {PLAN_PRICE_FIELDS.map(({ key, label }) => (
            <SummaryItem key={key} label={label}>
              {form[key] === null ? '—' : formatINR(form[key])}
            </SummaryItem>
          ))}
          {PLAN_LIMIT_FIELDS.map(({ key, label }) => (
            <SummaryItem key={key} label={label}>
              {form[key] === null ? '—' : form[key].toLocaleString('en-IN')}
            </SummaryItem>
          ))}
        </div>
        <SummaryItem label={`Modules (${form.enabledModules.length}/${ALL_MODULES.length})`}>
          {form.enabledModules.join(', ') || 'None selected'}
        </SummaryItem>
        <SummaryItem label={`Integrations (${integrationNames.length}/${INTEGRATIONS.length})`}>
          {integrationNames.join(', ') || 'None selected'}
        </SummaryItem>
      </dl>
    </FormSection>
  )
}

/**
 * Four-step form to add a plan, or edit `plan` when it is given.
 * The form is filled once, so give the modal a new `key` each time it opens.
 */
export function PlanEditorModal({ open, plan, plans, onClose, onSave }) {
  const [form, setForm] = useState(() => createPlanForm(plan))
  const [step, setStep] = useState('basics')
  // Steps whose errors are shown: those the user has tried to leave
  const [checkedSteps, setCheckedSteps] = useState([])

  const topRef = useRef(null)

  // Start each step at the top, even if the last one was scrolled down
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'nearest' })
  }, [step])

  const errors = validatePlanForm(form, plans.filter((p) => p.id !== plan?.id))
  const shownErrors = checkedSteps.includes(step) ? errors[step] : {}
  const stepIndex = STEPS.indexOf(step)
  const isLastStep = stepIndex === STEPS.length - 1

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }))
  const toggle = (field, value) =>
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field].filter((v) => v !== value) : [...prev[field], value],
    }))

  /** First of the given steps with errors. Also shows that step's errors. */
  const stopAtInvalid = (steps) => {
    const invalid = steps.find((key) => Object.keys(errors[key]).length > 0)
    if (invalid) {
      setCheckedSteps((prev) => [...new Set([...prev, invalid])])
      setStep(invalid)
    }
    return Boolean(invalid)
  }

  // Going back is always allowed; going forward needs valid steps on the way
  const goTo = (target) => {
    const targetIndex = STEPS.indexOf(target)
    if (targetIndex > stepIndex && stopAtInvalid(STEPS.slice(0, targetIndex))) return
    setStep(target)
  }

  const handleSubmit = () => {
    if (!open) return
    if (!isLastStep) {
      goTo(STEPS[stepIndex + 1])
      return
    }
    if (stopAtInvalid(STEPS)) return
    onSave(planFormToPayload(form, plan))
  }

  const tabs = [
    { key: 'basics', label: '1. Basics & Pricing' },
    { key: 'limits', label: '2. Limits' },
    { key: 'modules', label: `3. Modules (${form.enabledModules.length}/${ALL_MODULES.length})` },
    { key: 'integrations', label: `4. Integrations (${form.enabledIntegrations.length}/${INTEGRATIONS.length})` },
  ]

  const numberField = ({ key, label }) => (
    <NumberInput
      key={key}
      label={label}
      value={form[key]}
      onChange={(value) => update({ [key]: value })}
      error={shownErrors[key]}
      required
    />
  )

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={plan ? `Configure ${plan.name} Plan` : 'Add Plan Tree'}
      description="Fields marked * are mandatory."
      size="2xl"
      footer={
        <>
          <Button variant="secondary" className="subscription-plans-cancel" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="secondary" disabled={stepIndex === 0} onClick={() => goTo(STEPS[stepIndex - 1])}>
            Previous
          </Button>
          <Button type="submit" form="plan-editor-form">
            {isLastStep ? 'Save Plan Changes' : 'Next'}
          </Button>
        </>
      }
    >
      <Form id="plan-editor-form" onSubmit={handleSubmit} noValidate>
        <div ref={topRef} />
        <div className="subscription-plans-steps">
          <Tabs tabs={tabs} activeTab={step} onChange={goTo} />
        </div>

        {step === 'basics' && (
          <div className="grid-1 gap-4 form-grid">
            <Input
              label="Plan Name"
              value={form.name}
              onChange={(e) => update({ name: e.target.value })}
              error={shownErrors.name}
              required
            />
            <Input
              label="Tagline / Description"
              value={form.tagline}
              onChange={(e) => update({ tagline: e.target.value })}
            />
            {PLAN_PRICE_FIELDS.map(numberField)}
            <Select
              label="Plan Status"
              options={PLAN_STATUS_OPTIONS}
              value={form.status}
              onChange={(e) => update({ status: e.target.value })}
              error={shownErrors.status}
              required
            />
          </div>
        )}

        {step === 'limits' && <div className="grid-1 gap-4 form-grid">{PLAN_LIMIT_FIELDS.map(numberField)}</div>}

        {step === 'modules' && (
          <div className="stack-md">
            <div className="row between wrap gap-2">
              <span className="text-small text-muted" aria-live="polite">
                {form.enabledModules.length}/{ALL_MODULES.length} modules selected
              </span>
              <div className="row wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => update({ enabledModules: ALL_MODULES })}>
                  Enable All
                </Button>
                <Button size="sm" variant="secondary" onClick={() => update({ enabledModules: [] })}>
                  Disable All
                </Button>
                <Button size="sm" variant="secondary" onClick={() => update({ enabledModules: CORE_MODULES })}>
                  Core Only
                </Button>
              </div>
            </div>
            {MODULE_GROUPS.map((group) => (
              <CheckboxGroup
                key={group.title}
                title={group.title}
                options={group.items.map((mod) => ({ value: mod, label: mod }))}
                selected={form.enabledModules}
                onToggle={(mod) => toggle('enabledModules', mod)}
              />
            ))}
          </div>
        )}

        {step === 'integrations' && (
          <div className="stack-md">
            <div className="text-small text-muted" aria-live="polite">
              {form.enabledIntegrations.length}/{INTEGRATIONS.length} integrations selected
            </div>
            <CheckboxGroup
              title="Platform Integrations"
              options={INTEGRATIONS.map((i) => ({ value: i.id, label: i.name }))}
              selected={form.enabledIntegrations}
              onToggle={(id) => toggle('enabledIntegrations', id)}
            />
            <PlanSummary form={form} />
          </div>
        )}
      </Form>
    </Modal>
  )
}
