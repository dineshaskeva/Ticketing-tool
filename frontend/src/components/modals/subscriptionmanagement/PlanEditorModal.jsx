import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCheck, X } from 'lucide-react'
import {
  Badge,
  Button,
  Checkbox,
  Form,
  FormSection,
  Input,
  Modal,
  NumberInput,
  PlanBadge,
  PlanOverview,
  Select,
  Tabs,
} from '@/components/elements'
import { getDefaultTicketingModules } from '@/utils/entities/platformUtils'
import {
  ANNUAL_RULE_FIELDS,
  ANNUAL_RULE_OPTIONS,
  createPlanForm,
  getAnnualPrice,
  getAnnualSaving,
  getPlanIntegrations,
  getPlanSavePercent,
  PLAN_LIMIT_FIELDS,
  PLAN_PRICE_FIELDS,
  PLAN_STATUS_OPTIONS,
  planFormToPayload,
  validatePlanForm,
} from '@/utils/entities/planUtils'
import { getModuleGroups } from '@/utils/entities/subscriptionUtils'
import { getPlanStyle } from '@/utils/entities/planStyle'
import { formatINR } from '@/utils/helpers/formatters'

const ALL_MODULES = getDefaultTicketingModules()
const MODULE_GROUPS = getModuleGroups()
const INTEGRATIONS = getPlanIntegrations()
const STEPS = ['basics', 'limits', 'modules', 'integrations']

function CheckboxGroup({ title, options, selected, onToggle }) {
  const selectedCount = options.filter((o) => selected.includes(o.value)).length
  return (
    <div role="group" aria-label={title} className="stack-sm-tight p-4 rounded-3 subscription-plans-title-panel">
      <div className="row between gap-2 pb-2 subscription-plans-group-header">
        <div className="text-11px text-muted bold caps">{title}</div>
        <span className="text-tiny-faint text-semibold">
          {selectedCount}/{options.length}
        </span>
      </div>
      <div className="grid-1 gap-2 subscription-plans-option-grid">
        {options.map(({ value, label }) => {
          const isChecked = selected.includes(value)
          return (
            <div
              key={value}
              className={`subscription-plans-check-item ${isChecked ? 'is-checked' : ''}`}
            >
              <Checkbox checked={isChecked} onChange={() => onToggle(value)} label={label} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** "5/14 modules selected" with buttons to select or clear them all. */
function SelectionToolbar({ selected, all, noun, onChange }) {
  return (
    <div className="row between wrap gap-3 p-3-bg-surface-muted rounded-3 subscription-plans-toolbar">
      <span className="text-small text-semibold text-title" aria-live="polite">
        {selected.length}/{all.length} {noun} selected
      </span>
      <div className="row wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          leftIcon={<CheckCheck className="icon-sm" />}
          disabled={selected.length === all.length}
          onClick={() => onChange(all)}
        >
          Select All
        </Button>
        <Button
          size="sm"
          variant="danger-outline"
          leftIcon={<X className="icon-sm" />}
          disabled={selected.length === 0}
          onClick={() => onChange([])}
        >
          Clear All
        </Button>
      </div>
    </div>
  )
}

/** The annual price the chosen billing rule gives, and what it saves over 12 monthly payments. */
function AnnualPriceResult({ form }) {
  const annualPrice = getAnnualPrice(form)
  const saving = getAnnualSaving(form.monthlyPrice, annualPrice)
  return (
    <div className="annual-price-result" aria-live="polite">
      <span className="text-small text-muted">Calculated Annual Price</span>
      <div>
        <strong className="annual-price-value">{annualPrice === null ? '—' : formatINR(annualPrice)}</strong>
        <span className="text-small text-muted"> / yr</span>
      </div>
      {saving > 0 && (
        <span className="annual-price-saving">
          Saves {formatINR(saving)} ({getPlanSavePercent({ ...form, annualPrice })}% off)
        </span>
      )}
    </div>
  )
}

function PlanSummary({ form }) {
  const isActive = form.status !== 'inactive'
  const name = form.name.trim() || 'New Plan'
  return (
    <FormSection title="Plan Summary" columns={false}>
      <div className={`stack-md plan-tone-${getPlanStyle(name).color}`}>
        <div className="row wrap gap-2">
          <PlanBadge name={name} size="lg" />
          <Badge tone={isActive ? 'emerald' : 'slate'} dot>{isActive ? 'Active' : 'Inactive'}</Badge>
          {form.tagline.trim() && <span className="text-small text-muted">{form.tagline.trim()}</span>}
        </div>
        <PlanOverview plan={{ ...form, annualPrice: getAnnualPrice(form) }} showLimits />
      </div>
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
  // Switching to a custom price starts from the price the last rule gave
  const changeAnnualRule = (annualBillingRule) =>
    setForm((prev) => ({
      ...prev,
      annualBillingRule,
      annualPrice: annualBillingRule === 'custom' ? getAnnualPrice(prev) : prev.annualPrice,
    }))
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

  // Allow free navigation between tabs/steps; validate all steps on final save
  const goTo = (target) => {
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

  const numberField = ({ key, label, min = 0, max }) => (
    <NumberInput
      key={key}
      label={label}
      value={form[key]}
      min={min}
      {...(max && { max })}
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
          <Button
            variant="secondary"
            leftIcon={<ArrowLeft className="icon-sm" />}
            disabled={stepIndex === 0}
            onClick={() => goTo(STEPS[stepIndex - 1])}
          >
            Previous
          </Button>
          <Button
            type="submit"
            form="plan-editor-form"
            leftIcon={isLastStep && <Check className="icon-sm" />}
            rightIcon={!isLastStep && <ArrowRight className="icon-sm" />}
          >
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
          <div className="stack-md">
            <FormSection title="Plan Details">
              <Input
                label="Plan Name"
                placeholder="e.g. Growth, Enterprise"
                value={form.name}
                onChange={(e) => update({ name: e.target.value })}
                error={shownErrors.name}
                required
              />
              <Select
                label="Plan Status"
                options={PLAN_STATUS_OPTIONS}
                value={form.status}
                onChange={(e) => update({ status: e.target.value })}
                error={shownErrors.status}
                required
              />
              <div className="form-wide">
                <Input
                  label="Tagline / Description"
                  placeholder="Short summary of who this plan is built for"
                  value={form.tagline}
                  onChange={(e) => update({ tagline: e.target.value })}
                />
              </div>
            </FormSection>

            <FormSection title="Pricing (INR)" columns={false}>
              <div className="stack-md">
                <div className="grid-1 gap-4 form-grid">
                  {numberField(PLAN_PRICE_FIELDS[0])}
                  <Select
                    label="Annual Billing Rule"
                    options={ANNUAL_RULE_OPTIONS}
                    value={form.annualBillingRule}
                    onChange={(e) => changeAnnualRule(e.target.value)}
                    required
                  />
                </div>
                <div className="annual-price-panel">
                  {numberField(ANNUAL_RULE_FIELDS[form.annualBillingRule])}
                  <AnnualPriceResult form={form} />
                </div>
              </div>
            </FormSection>
          </div>
        )}

        {step === 'limits' && (
          <div className="stack-md">
            <FormSection title="Workspace Capacity" columns={false}>
              <div className="grid-1 gap-4 subscription-plans-limits-grid">
                {PLAN_LIMIT_FIELDS.slice(0, 3).map(numberField)}
              </div>
            </FormSection>

            <FormSection title="Monthly Usage Quotas">
              {PLAN_LIMIT_FIELDS.slice(3).map(numberField)}
            </FormSection>
          </div>
        )}

        {step === 'modules' && (
          <div className="stack-md">
            <SelectionToolbar
              selected={form.enabledModules}
              all={ALL_MODULES}
              noun="modules"
              onChange={(enabledModules) => update({ enabledModules })}
            />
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
            <SelectionToolbar
              selected={form.enabledIntegrations}
              all={INTEGRATIONS.map((item) => item.id)}
              noun="integrations"
              onChange={(enabledIntegrations) => update({ enabledIntegrations })}
            />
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
