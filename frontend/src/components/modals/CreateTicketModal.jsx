import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Paperclip, Save, Upload, X } from 'lucide-react'
import { Button, CreatableSelect, Modal, Select } from '@/components/elements'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addDepartment, selectTicketSettings } from '@/redux/slices/financeSlice'
import { createTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { getCountryCodes } from '@/utils/entities/ticketUtils'

const COUNTRY_CODES = getCountryCodes()

export function CreateTicketModal({ open, onClose, onSuccess }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const users = useSelector((s) => s.users.users)
  const ticketSettingsMap = useSelector((s) => s.finance.ticketSettings)
  const tickets = useSelector((s) => s.tickets.tickets)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const draftStorageKey = `askeva-ticket-draft-${companyId}-${currentUser?.id || 'anon'}`
  const fileInputRef = useRef(null)

  const settings = useMemo(
    () => selectTicketSettings(store.getState(), companyId),
    // oxlint-disable-next-line react/exhaustive-deps
    [companyId, ticketSettingsMap, store]
  )

  const departmentOptions = useMemo(() => {
    const policyCats = Array.isArray(settings?.ticketRaisingPolicies?.categories)
      ? settings.ticketRaisingPolicies.categories.filter((c) => c.active).map((c) => c.name)
      : []
    const base = settings?.departments?.length
      ? settings.departments
      : ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing']
    const merged = Array.from(new Set(['OH', 'OP', ...base, ...policyCats]))
    return merged.map((d) => ({ value: d, label: d }))
  }, [settings?.departments, settings?.ticketRaisingPolicies?.categories])

  const staffAssignees = useMemo(
    () =>
      users.filter(
        (u) => {
          const r = normalizeRole(u.role, u.tier)
          return (
            u.companyId === companyId &&
            (isAgentRole(r) || r === 'MANAGER') &&
            u.status === 'active'
          )
        }
      ),
    [users, companyId]
  )

  const companyCustomers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === companyId &&
          normalizeRole(u.role, u.tier) === 'CUSTOMER' &&
          u.status === 'active'
      ),
    [users, companyId]
  )

  const [department, setDepartment] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
  const [priority, setPriority] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [mobileNumber, setMobileNumber] = useState('')
  const [companyName, setCompanyName] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [attachments, setAttachments] = useState([])
  const [testField, setTestField] = useState('')
  const [subDept, setSubDept] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false)
  const [mobileMatchedCustomer, setMobileMatchedCustomer] = useState(null)
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false)

  useEffect(() => {
    if (!open) return
    try {
      const raw = localStorage.getItem(draftStorageKey)
      if (!raw) {
        setHasRestoredDraft(false)
        return
      }
      const d = JSON.parse(raw)
      if (d && typeof d === 'object') {
        if (d.department) setDepartment(d.department)
        if (d.assigneeId) setAssigneeId(d.assigneeId)
        if (d.priority) setPriority(d.priority)
        if (d.customerName) setCustomerName(d.customerName)
        if (d.countryCode) setCountryCode(d.countryCode)
        if (d.mobileNumber) setMobileNumber(d.mobileNumber)
        if (d.companyName) setCompanyName(d.companyName)
        if (d.description) setDescription(d.description)
        if (d.subject) setSubject(d.subject)
        if (d.testField) setTestField(d.testField)
        if (d.subDept) setSubDept(d.subDept)
        setHasRestoredDraft(true)
      }
    } catch {
      setHasRestoredDraft(false)
    }
  }, [open, draftStorageKey])

  const customerSuggestions = useMemo(() => {
    const q = customerName.trim().toLowerCase()
    if (!q) return companyCustomers.slice(0, 6)
    return companyCustomers
      .filter(
        (c) =>
          (c.name || '').toLowerCase().includes(q) ||
          (c.email || '').toLowerCase().includes(q) ||
          (c.phone || '').includes(q)
      )
      .slice(0, 6)
  }, [companyCustomers, customerName])

  const similarOpenTickets = useMemo(() => {
    const q = subject.trim().toLowerCase()
    if (q.length < 4) return []
    const tokens = q.split(/\s+/).filter((w) => w.length >= 3)
    return tickets
      .filter((t) => {
        if (t.companyId !== companyId) return false
        if (['resolved', 'closed'].includes(t.status)) return false
        const title = (t.title || t.subject || '').toLowerCase()
        if (title.includes(q)) return true
        return tokens.length > 0 && tokens.filter((tok) => title.includes(tok)).length >= Math.min(2, tokens.length)
      })
      .slice(0, 3)
  }, [subject, tickets, companyId])

  const resetForm = () => {
    setDepartment('')
    setAssigneeId('')
    setPriority('')
    setCustomerName('')
    setCountryCode('+91')
    setMobileNumber('')
    setCompanyName('')
    setDescription('')
    setSubject('')
    setAttachments([])
    setTestField('')
    setSubDept('')
    setErrors({})
    setShowCustomerSuggestions(false)
    setMobileMatchedCustomer(null)
    setHasRestoredDraft(false)
  }

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey)
    } catch {
      // ignore storage error
    }
    resetForm()
    dispatch(addToast({ title: 'Draft discarded', message: 'Cleared saved ticket draft.', type: 'info' }))
  }

  const handleSaveDraft = () => {
    const payload = {
      department,
      assigneeId,
      priority,
      customerName,
      countryCode,
      mobileNumber,
      companyName,
      description,
      subject,
      testField,
      subDept,
      savedAt: new Date().toISOString(),
    }
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(payload))
      dispatch(addToast({
        title: 'Draft saved',
        message: 'You can resume this ticket anytime from Create Ticket.',
        type: 'success',
      }))
      onClose?.()
    } catch {
      dispatch(addToast({ title: 'Could not save draft', message: 'Storage quota exceeded.', type: 'error' }))
    }
  }

  const handleClose = () => {
    if (submitting) return
    resetForm()
    onClose?.()
  }

  const applyCustomerRecord = (matched) => {
    if (!matched) return
    setCustomerName(matched.name || '')
    if (matched.phone) {
      const digits = matched.phone.replace(/\D/g, '').slice(-10)
      if (digits) setMobileNumber(digits)
    }
    if (matched.organization) setCompanyName(matched.organization)
    setMobileMatchedCustomer(matched)
    setShowCustomerSuggestions(false)
    setErrors((prev) => ({ ...prev, customerName: '', mobileNumber: '' }))
  }

  const handleCustomerNameChange = (value) => {
    setCustomerName(value)
    setShowCustomerSuggestions(true)
    setErrors((prev) => ({ ...prev, customerName: '' }))
    const matched = companyCustomers.find(
      (c) => c.name.toLowerCase() === value.trim().toLowerCase()
    )
    if (matched) applyCustomerRecord(matched)
  }

  const handleMobileNumberChange = (raw) => {
    const digits = raw.replace(/\D/g, '')
    setMobileNumber(digits)
    setErrors((prev) => ({ ...prev, mobileNumber: '' }))
    if (digits.length >= 7) {
      const matched = companyCustomers.find((c) => {
        const custDigits = (c.phone || '').replace(/\D/g, '')
        return custDigits && (custDigits.endsWith(digits) || digits.endsWith(custDigits.slice(-10)))
      })
      if (matched) {
        setMobileMatchedCustomer(matched)
        if (!customerName.trim()) setCustomerName(matched.name || '')
        if (!companyName.trim() && matched.organization) setCompanyName(matched.organization)
        return
      }
    }
    setMobileMatchedCustomer(null)
  }

  const handleFilesSelected = (fileList) => {
    const incoming = Array.from(fileList || []).map((f, idx) => ({
      id: `file-${Date.now()}-${idx}`,
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
      previewUrl: f.type?.startsWith('image/') ? URL.createObjectURL(f) : null,
    }))
    setAttachments((prev) => [...prev, ...incoming].slice(0, 3))
  }

  const validate = () => {
    const next = {}
    if (!department) next.department = 'Please select department'
    if (!assigneeId) next.assigneeId = 'Please select assignee'
    if (!priority) next.priority = 'Please select priority'
    if (!customerName.trim()) next.customerName = 'Please enter customer name'
    if (!mobileNumber.trim() || mobileNumber.replace(/\D/g, '').length < 10) {
      next.mobileNumber = 'Please enter 10 digit mobile number'
    }
    if (!description.trim()) next.description = 'Please enter description'
    if (!subject.trim()) next.subject = 'Please enter subject'
    if (!testField.trim()) next.testField = 'Please enter test field'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate() || !currentUser) return

    setSubmitting(true)
    setTimeout(() => {
      const matchedCustomer = companyCustomers.find(
        (c) => c.name.toLowerCase() === customerName.trim().toLowerCase()
      )
      const created = dispatch(createTicket({
        title: subject.trim(),
        subject: subject.trim(),
        department,
        subDepartment: subDept,
        description: description.trim(),
        category: department,
        requestedPriority: priority,
        source: 'web',
        customerId: matchedCustomer?.id || '',
        customerName: customerName.trim(),
        customerPhone: `${countryCode} ${mobileNumber.trim()}`,
        customerCompany: companyName.trim(),
        assigneeId,
        companyId: currentUser.companyId,
        createdBy: currentUser.id,
        attachments,
        testField: testField.trim(),
      }))
      try {
        localStorage.removeItem(draftStorageKey)
      } catch {
        // ignore
      }
      setSubmitting(false)
      resetForm()
      onSuccess?.(created)
    }, 350)
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Create New Ticket"
      size="2xl"
      footer={
        <div className="row between wrap-gap-2 full-width">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <div className="row gap-2">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<Save className="icon-sm" />}
              onClick={handleSaveDraft}
              disabled={submitting}
            >
              Save as Draft
            </Button>
            <Button type="submit" form="create-new-ticket-modal-form" loading={submitting}>
              Create Ticket
            </Button>
          </div>
        </div>
      }
    >
      <form id="create-new-ticket-modal-form" onSubmit={handleSubmit} className="stack-md">
        {hasRestoredDraft && (
          <div className="row text-small between rounded-3 gap-2 create-ticket-modal-restored-saved-ticket-panel">
            <span>Restored your saved ticket draft.</span>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="text-semibold hover-underline clickable text-danger-600"
            >
              Discard Draft
            </button>
          </div>
        )}
        {/* Row 1: Department / Assign To / Priority */}
        <div className="grid-1 gap-4 create-ticket-modal-grid">
          <CreatableSelect
            label="Department"
            required
            placeholder="Select department"
            value={department}
            onChange={(val) => {
              setDepartment(val)
              setErrors((prev) => ({ ...prev, department: '' }))
            }}
            onAddOption={(val) => dispatch(addDepartment(companyId, val))}
            addPlaceholder="New department..."
            addButtonLabel="Add"
            error={errors.department}
            options={departmentOptions}
          />

          <Select
            label="Assign To"
            required
            placeholder={department ? 'Select assignee' : 'Select department first'}
            disabled={!department}
            value={assigneeId}
            onChange={(e) => {
              setAssigneeId(e.target.value)
              setErrors((prev) => ({ ...prev, assigneeId: '' }))
            }}
            error={errors.assigneeId}
            options={[
              { value: 'auto', label: 'Auto-assign (Least loaded)' },
              ...staffAssignees.map((a) => ({
                value: a.id,
                label: `${a.name}${a.tier ? ` (${a.tier})` : ''}`,
              })),
            ]}
          />

          <Select
            label="Priority"
            required
            placeholder="Select priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value)
              setErrors((prev) => ({ ...prev, priority: '' }))
            }}
            error={errors.priority}
            options={[
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
              { value: 'critical', label: 'Critical' },
            ]}
          />
        </div>

        {/* Row 2: Customer Name / Mobile Number */}
        <div className="grid-1 gap-4 two-column-grid">
          <div className="anchor">
            <label className="text-body block medium mb-1-5-body">
              <span className="required-mark mr-1">*</span>Customer Name
            </label>
            <input
              type="text"
              placeholder="Enter customer name"
              value={customerName}
              onFocus={() => setShowCustomerSuggestions(true)}
              onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 150)}
              onChange={(e) => handleCustomerNameChange(e.target.value)}
              className={cn(
                'input full-width',
                errors.customerName ? 'field-invalid' : 'edge-default'
              )}
            />
            {showCustomerSuggestions && customerSuggestions.length > 0 && (
              <div className="divided-list overflow-y-auto rounded-3-border mt-1 bg-surface create-ticket-modal-box">
                {customerSuggestions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      applyCustomerRecord(c)
                    }}
                    className="full-width clickable smooth p-2x3 text-left create-ticket-modal-name-button"
                  >
                    <div className="text-small text-semibold text-strong-2">{c.name}</div>
                    <div className="text-11px text-muted">
                      {c.phone || c.email} {c.organization ? `· ${c.organization}` : ''}
                    </div>
                  </button>
                ))}
              </div>
            )}
            {errors.customerName && (
              <p className="text-small mt-1 text-danger-600">{errors.customerName}</p>
            )}
          </div>

          <div>
            <label className="text-body block medium mb-1-5-body">
              <span className="required-mark mr-1">*</span>Mobile Number
            </label>
            <div className="flex">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                aria-label="Country code"
                className="input create-ticket-modal-country-code-select"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                placeholder="Enter 10 digit number"
                maxLength={10}
                value={mobileNumber}
                onChange={(e) => handleMobileNumberChange(e.target.value)}
                className={cn(
                  'input full-width create-ticket-modal-enter-digit-number-input',
                  errors.mobileNumber ? 'field-invalid' : 'edge-default'
                )}
              />
            </div>
            {mobileMatchedCustomer && (
              <p className="row text-small text-success-700 mt-1 gap-1">
                <CheckCircle2 className="icon-sm" />
                Linked customer: {mobileMatchedCustomer.name}
                {mobileMatchedCustomer.organization ? ` (${mobileMatchedCustomer.organization})` : ''}
              </p>
            )}
            {errors.mobileNumber && (
              <p className="text-small mt-1 text-danger-600">{errors.mobileNumber}</p>
            )}
          </div>
        </div>

        {/* Row 3: Company Name */}
        <div>
          <label className="text-body block medium mb-1-5-body">
            Company Name
          </label>
          <input
            type="text"
            placeholder="Enter company name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="input full-width"
          />
        </div>

        {/* Row 4: Description */}
        <div>
          <label className="text-body block medium mb-1-5-body">
            <span className="required-mark mr-1">*</span>Description
          </label>
          <textarea
            rows={4}
            placeholder="Enter Description"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              setErrors((prev) => ({ ...prev, description: '' }))
            }}
            className={cn(
              'input input-area full-width create-ticket-modal-enter-description-textarea',
              errors.description ? 'field-invalid' : 'edge-default'
            )}
          />
          <div className="row between mt-1">
            {errors.description ? (
              <p className="text-small text-danger-600">{errors.description}</p>
            ) : (
              <span />
            )}
            <span className="text-small text-faint tabular">{description.length}</span>
          </div>
        </div>

        {/* Row 5: Subject */}
        <div>
          <label className="text-body block medium mb-1-5-body">
            <span className="required-mark mr-1">*</span>Subject
          </label>
          <div className="anchor">
            <input
              type="text"
              maxLength={75}
              placeholder="Enter Subject"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value)
                setErrors((prev) => ({ ...prev, subject: '' }))
              }}
              className={cn(
                'input full-width create-ticket-modal-enter-subject-input',
                errors.subject ? 'field-invalid' : 'edge-default'
              )}
            />
            <span className="text-small text-faint tabular pointer-events-none top-2-5 create-ticket-modal-label-3">
              {subject.length} / 75
            </span>
          </div>
          {errors.subject && (
            <p className="text-small mt-1 text-danger-600">{errors.subject}</p>
          )}
          {similarOpenTickets.length > 0 && (
            <div className="stack-tight text-small rounded-3 bg-warning-50 mt-2 create-ticket-modal-possible-duplicate-open-panel">
              <div className="row gap-1-5 text-semibold">
                <AlertTriangle className="icon-sm no-shrink-warning-600" />
                Possible duplicate open ticket(s) found:
              </div>
              <ul className="stack-0-5 text-11px create-ticket-modal-list">
                {similarOpenTickets.map((tk) => (
                  <li key={tk.id}>
                    <span className="text-semibold code-text">{tk.id}</span> — {tk.title} ({tk.status})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Row 6: Document Upload Bar */}
        <div>
          <label className="text-body block medium mb-1-5-body">Document</label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={(e) => {
              handleFilesSelected(e.target.files)
              e.target.value = ''
            }}
            className="is-hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-md full-width"
          >
            <Upload className="icon-md text-muted" />
            <span>Upload File</span>
          </button>

          {attachments.length > 0 && (
            <div className="flex-gap-2 wrap mt-2">
              {attachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-row text-small rounded-2-border gap-1-5 bg-surface-muted-body create-ticket-modal-name-label"
                >
                  <Paperclip className="text-faint icon-xs" />
                  <span className="ellipsis create-ticket-modal-name-label-2">{file.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== file.id))
                    }
                    className="delete-button"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="icon-sm" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Row 7: Test field */}
        <div>
          <label className="text-body block medium mb-1-5-body">
            <span className="required-mark mr-1">*</span>Test field
          </label>
          <div className="anchor">
            <input
              type="text"
              placeholder="Test field"
              value={testField}
              onChange={(e) => {
                setTestField(e.target.value)
                setErrors((prev) => ({ ...prev, testField: '' }))
              }}
              className={cn(
                'input full-width create-ticket-modal-test-field-input',
                errors.testField ? 'field-invalid' : 'edge-default'
              )}
            />
            <span className="text-small text-faint tabular pointer-events-none top-2-5 create-ticket-modal-label-3">
              {testField.length}
            </span>
          </div>
          {errors.testField && (
            <p className="text-small mt-1 text-danger-600">{errors.testField}</p>
          )}
        </div>

        {/* Row 8: dept */}
        <div>
          <label className="text-body block medium mb-1-5-body">dept</label>
          <input
            type="text"
            placeholder="dev"
            value={subDept}
            onChange={(e) => setSubDept(e.target.value)}
            className="input full-width"
          />
        </div>
      </form>
    </Modal>
  )
}
