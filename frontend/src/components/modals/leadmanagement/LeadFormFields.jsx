import { FormSection, Input, MultiSelect, Select, Textarea } from '@/components/elements'
import { useSelector } from 'react-redux'
import { completeUrl } from '@/utils/helpers/formatters'
import {
  getDefaultLeadSources,
  getLeadChannels,
  getLeadPriorities,
  getLeadStatuses,
  getSalespeople,
  withCurrent,
} from '@/utils/entities/leadUtils'

/** All the lead inputs, shared by the Add and Edit lead forms. `onChange` gets the changed fields. */
export function LeadFormFields({ lead, onChange, minFollowUpDate }) {
  const industries = useSelector((s) => s.platform.industries)
  const users = useSelector((s) => s.users.users)

  const bind = (field) => ({
    value: lead[field] ?? '',
    onChange: (e) => onChange({ [field]: e.target.value }),
  })

  return (
    <>
      <FormSection title="Business Information">
        <Input label="Business Name" placeholder="e.g. Acme Technologies" {...bind('businessName')} required />
        <Select
          label="Industry Type"
          placeholder="Select industry"
          options={withCurrent(industries, lead.industry)}
          {...bind('industry')}
          required
        />
        <Input
          label="Company Website"
          type="url"
          placeholder="https://example.com"
          {...bind('website')}
          onBlur={() => {
            const website = completeUrl(lead.website)
            if (website !== (lead.website || '')) onChange({ website })
          }}
        />
      </FormSection>

      <FormSection title="Contact Information">
        <Input label="Contact Person" placeholder="Full name" {...bind('contactPerson')} required />
        <Input label="Designation" placeholder="e.g. Operations Head" {...bind('designation')} />
        <Input label="Email" type="email" placeholder="name@company.com" {...bind('email')} required />
        <Input
          label="Phone Number"
          type="tel"
          placeholder="+91 98765 43210"
          pattern="[0-9+\(\)\-\s]{7,20}"
          title="Enter a valid phone number, for example +91 98765 43210"
          {...bind('phone')}
          required
        />
      </FormSection>

      <FormSection title="Lead Management">
        <Select
          label="Lead Source"
          placeholder="Select source"
          options={withCurrent(getDefaultLeadSources(), lead.leadSource)}
          {...bind('leadSource')}
          required
        />
        <Select label="Status" options={withCurrent(getLeadStatuses(), lead.status)} {...bind('status')} required />
        <Select
          label="Lead Priority"
          options={getLeadPriorities()}
          value={lead.priority || 'Medium'}
          onChange={(e) => onChange({ priority: e.target.value })}
        />
        <Select
          label="Assigned Salesperson"
          placeholder="Select salesperson"
          options={getSalespeople(users).map((u) => ({ value: u.id, label: u.name }))}
          {...bind('assignedToId')}
        />
        <Input label="Follow-Up Date" type="date" min={minFollowUpDate} {...bind('followUpDate')} />
      </FormSection>

      <FormSection title="SaaS Requirements">
        <Input
          label="Expected Number of Users"
          type="number"
          min={1}
          step={1}
          placeholder="e.g. 25"
          {...bind('expectedUsers')}
        />
        <MultiSelect
          label="Required Channels"
          placeholder="Select channels"
          options={getLeadChannels()}
          value={lead.requiredChannels || []}
          onChange={(requiredChannels) => onChange({ requiredChannels })}
        />
        <div className="form-wide">
          <Textarea
            label="Remarks / Business Requirements"
            placeholder="Describe what the business needs"
            rows={3}
            {...bind('remarks')}
          />
        </div>
      </FormSection>
    </>
  )
}
