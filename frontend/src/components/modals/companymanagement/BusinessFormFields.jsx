import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { Button, CreatableSelect, FormSection, Input, Select, Textarea } from '@/components/elements'
import { COUNTRIES, INDIAN_STATES } from '@/data/businessForm'
import { addIndustry } from '@/redux/slices/platformSlice'
import { completeUrl } from '@/utils/helpers/formatters'

/* Fields shared by the Create and Edit Business forms.
   `bind(field)` gives an input its value and onChange, `change(patch)` updates several values. */

const PHONE_RULES = {
  type: 'tel',
  placeholder: '+91 98765 43210',
  pattern: '[0-9+\\(\\)\\-\\s]{7,20}',
  title: 'Enter a valid phone number, for example +91 98765 43210',
}

export function PasswordInput(props) {
  const [shown, setShown] = useState(false)
  return (
    <Input
      {...props}
      type={shown ? 'text' : 'password'}
      autoComplete="new-password"
      rightSlot={
        <Button
          variant="plain"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? `Hide ${props.label}` : `Show ${props.label}`}
          className="text-faint clickable hover-body"
        >
          {shown ? <EyeOff className="icon-md" /> : <Eye className="icon-md" />}
        </Button>
      }
    />
  )
}

export function BusinessInfoFields({ form, errors, change, bind }) {
  const dispatch = useDispatch()
  const industries = useSelector((s) => s.platform.industries)
  const isIndia = form.country === 'India'

  return (
    <FormSection title="Business Information">
      <Input label="Business / Company Name" placeholder="e.g. Acme Tech Pvt Ltd" {...bind('name')} required />
      <CreatableSelect
        label="Industry"
        placeholder="Select industry"
        addPlaceholder="Add new industry"
        options={industries}
        value={form.industry}
        onChange={(industry) => change({ industry })}
        onAddOption={(name) => dispatch(addIndustry(name))}
        error={errors.industry}
        required
      />
      <Input
        label="GSTIN"
        placeholder="27AAACR5055K1Z7"
        maxLength={15}
        pattern="[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]"
        title="Enter a valid 15-character GSTIN, for example 27AAACR5055K1Z7"
        value={form.gstin}
        onChange={(e) => change({ gstin: e.target.value.trim().toUpperCase() })}
      />
      <Input label="Business Email" type="email" placeholder="contact@company.com" {...bind('businessEmail')} required />
      <Input label="Business Phone Number" {...PHONE_RULES} {...bind('businessPhone')} required />
      <Input
        label="Business Website"
        type="url"
        placeholder="https://example.com"
        {...bind('website')}
        onBlur={() => change({ website: completeUrl(form.website) })}
      />
      <div className="form-wide">
        <Textarea label="Business Address" placeholder="Building, street and area" rows={2} {...bind('address')} />
      </div>
      <Input label="City" placeholder="e.g. Chennai" {...bind('city')} />
      {isIndia ? (
        <Select
          label="State"
          placeholder="Select state"
          options={INDIAN_STATES}
          showSearch
          optionFilterProp="label"
          {...bind('state')}
        />
      ) : (
        <Input label="State" placeholder="State or province" {...bind('state')} />
      )}
      <Select
        label="Country"
        options={COUNTRIES}
        showSearch
        optionFilterProp="label"
        value={form.country}
        onChange={(e) => change({ country: e.target.value, state: '', pincode: '' })}
        required
      />
      <Input
        label="Pincode"
        placeholder={isIndia ? '600040' : 'Postal code'}
        {...(isIndia && {
          inputMode: 'numeric',
          maxLength: 6,
          pattern: '[1-9][0-9]{5}',
          title: 'Enter a 6-digit pincode',
        })}
        {...bind('pincode')}
      />
    </FormSection>
  )
}

/** Name, login email and mobile number of the owner. */
export function OwnerFields({ bind }) {
  return (
    <>
      <div className="form-wide">
        <Input label="Owner Full Name" placeholder="e.g. Priya Sharma" {...bind('ownerName')} required />
      </div>
      <Input
        label="Owner Email / Login Email"
        type="email"
        placeholder="owner@company.com"
        autoComplete="off"
        {...bind('ownerEmail')}
        required
      />
      <Input label="Owner Mobile Number" {...PHONE_RULES} {...bind('ownerPhone')} required />
    </>
  )
}
