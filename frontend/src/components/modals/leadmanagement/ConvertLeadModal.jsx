import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { Button, Form, FormSection, Input, Modal, Select } from '@/components/elements'
import { BusinessWelcomeModal } from '@/components/modals/companymanagement/BusinessWelcomeModal'
import { FREE_TRIAL_OPTION } from '@/data/leads'
import { convertLeadToTenant } from '@/redux/slices/platformSlice'
import { getStartingPlanOptions } from '@/utils/entities/leadUtils'
import { formatDate } from '@/utils/helpers/formatters'

const FORM_ID = 'convert-lead-form'
const TRIAL_MS = 14 * 86400000

/** Mounted only while the modal is open, so passwords never stay behind for the next lead. */
function ConvertLeadForm({ lead, onConverted }) {
  const dispatch = useDispatch()
  const plans = useSelector((s) => s.platform.plans)
  const [planId, setPlanId] = useState(FREE_TRIAL_OPTION.value)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [error, setError] = useState('')
  const [now] = useState(() => Date.now())
  const isTrial = planId === FREE_TRIAL_OPTION.value

  const handleSubmit = () => {
    const tooShort = password.length < 6
    const mismatch = password !== confirmPassword
    setPasswordError(tooShort ? 'Password must be at least 6 characters.' : '')
    setConfirmError(!tooShort && mismatch ? 'Passwords do not match.' : '')
    setError('')
    if (tooShort || mismatch) return

    const res = dispatch(convertLeadToTenant(lead.id, { planId, password }))
    if (!res.ok) {
      setError(res.error)
      return
    }
    onConverted({
      businessName: res.tenant.name,
      tenantId: res.tenant.id,
      ownerName: res.owner.name,
      planNote: `${isTrial ? FREE_TRIAL_OPTION.label : `${res.tenant.plan} plan`} starts today.`,
    })
  }

  return (
    <Form id={FORM_ID} onSubmit={handleSubmit} className="stack-md">
      <FormSection title="Plan" columns={false}>
        <Select
          label="Select Plan"
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
          options={getStartingPlanOptions(plans)}
          hint={
            isTrial
              ? `Free from ${formatDate(now)} to ${formatDate(now + TRIAL_MS)}`
              : 'Starts as a paid monthly subscription today.'
          }
          required
        />
      </FormSection>

      <FormSection title="Business Owner Login" columns={false}>
        <div className="grid-1 gap-4 form-grid">
          <Input label="Owner Name" value={lead.contactPerson} variant="filled" readOnly />
          <Input label="Login Email" value={lead.email} variant="filled" readOnly />
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={passwordError}
            rightSlot={
              <Button
                variant="plain"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                className="text-faint clickable hover-body"
              >
                {showPassword ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
              </Button>
            }
            required
          />
          <Input
            label="Confirm Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={confirmError}
            required
          />
        </div>
      </FormSection>

      {error && (
        <div role="alert" className="text-small medium bg-danger-50 text-danger-700 rounded-3 leads-convert-error-panel">
          {error}
        </div>
      )}
    </Form>
  )
}

/** Turns a lead into a Business Owner, then celebrates with a greeting. */
export function ConvertLeadModal({ lead, onClose }) {
  const navigate = useNavigate()
  const [converted, setConverted] = useState(null)

  return (
    <>
      <Modal
        open={Boolean(lead)}
        onClose={onClose}
        title="Convert to Business Owner"
        description={lead ? `Choose a plan and create the login for ${lead.businessName}.` : undefined}
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={FORM_ID} leftIcon={<CheckCircle2 className="icon-md" />}>
              Convert
            </Button>
          </>
        }
      >
        {lead && (
          <ConvertLeadForm
            key={lead.id}
            lead={lead}
            onConverted={(created) => {
              onClose()
              setConverted(created)
            }}
          />
        )}
      </Modal>

      <BusinessWelcomeModal
        business={converted}
        message="has been successfully converted to a Business Owner."
        onClose={() => setConverted(null)}
        onView={() => {
          setConverted(null)
          navigate(`/superadmin/companies?tenant=${converted.tenantId}`)
        }}
      />
    </>
  )
}
