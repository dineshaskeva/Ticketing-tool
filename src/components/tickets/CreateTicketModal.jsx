import { useMemo, useRef, useState } from 'react'
import { Paperclip, Upload, X } from 'lucide-react'
import { Button, CreatableSelect, Modal, Select } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/services/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'

const COUNTRY_CODES = [
  { value: '+91', label: '+91 India' },
  { value: '+1', label: '+1 US / CA' },
  { value: '+44', label: '+44 UK' },
  { value: '+971', label: '+971 UAE' },
]

export function CreateTicketModal({ open, onClose, onSuccess }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const ticketSettingsMap = useFinanceStore((s) => s.ticketSettings)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const addDepartment = useFinanceStore((s) => s.addDepartment)
  const createTicket = useTicketStore((s) => s.createTicket)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const fileInputRef = useRef(null)

  const settings = useMemo(
    () => getTicketSettings(companyId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getTicketSettings, companyId, ticketSettingsMap]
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
  }

  const handleClose = () => {
    if (submitting) return
    resetForm()
    onClose?.()
  }

  const handleCustomerNameChange = (value) => {
    setCustomerName(value)
    setErrors((prev) => ({ ...prev, customerName: '' }))
    const matched = companyCustomers.find(
      (c) => c.name.toLowerCase() === value.trim().toLowerCase()
    )
    if (matched) {
      if (matched.phone) {
        const digits = matched.phone.replace(/\D/g, '').slice(-10)
        if (digits) setMobileNumber(digits)
      }
      if (matched.organization) setCompanyName(matched.organization)
    }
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
      const created = createTicket({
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
      })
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
        <>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="create-new-ticket-modal-form" loading={submitting}>
            Create Ticket
          </Button>
        </>
      }
    >
      <form id="create-new-ticket-modal-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Row 1: Department / Assign To / Priority */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <CreatableSelect
            label="Department"
            required
            placeholder="Select department"
            value={department}
            onChange={(val) => {
              setDepartment(val)
              setErrors((prev) => ({ ...prev, department: '' }))
            }}
            onAddOption={(val) => addDepartment(companyId, val)}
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <span className="text-rose-500 mr-1">*</span>Customer Name
            </label>
            <input
              type="text"
              list="create-ticket-customer-list"
              placeholder="Enter customer name"
              value={customerName}
              onChange={(e) => handleCustomerNameChange(e.target.value)}
              className={cn(
                'w-full h-10 px-3 rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                errors.customerName ? 'border-rose-500' : 'border-slate-200'
              )}
            />
            <datalist id="create-ticket-customer-list">
              {companyCustomers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
            {errors.customerName && (
              <p className="mt-1 text-xs text-rose-600">{errors.customerName}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <span className="text-rose-500 mr-1">*</span>Mobile Number
            </label>
            <div className="flex">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                aria-label="Country code"
                className="h-10 px-2.5 rounded-l-lg border border-r-0 border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
                onChange={(e) => {
                  setMobileNumber(e.target.value.replace(/\D/g, ''))
                  setErrors((prev) => ({ ...prev, mobileNumber: '' }))
                }}
                className={cn(
                  'w-full h-10 px-3 rounded-r-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                  errors.mobileNumber ? 'border-rose-500' : 'border-slate-200'
                )}
              />
            </div>
            {errors.mobileNumber && (
              <p className="mt-1 text-xs text-rose-600">{errors.mobileNumber}</p>
            )}
          </div>
        </div>

        {/* Row 3: Company Name */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Company Name
          </label>
          <input
            type="text"
            placeholder="Enter company name"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* Row 4: Description */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            <span className="text-rose-500 mr-1">*</span>Description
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
              'w-full px-3 py-2.5 rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y',
              errors.description ? 'border-rose-500' : 'border-slate-200'
            )}
          />
          <div className="flex items-center justify-between mt-1">
            {errors.description ? (
              <p className="text-xs text-rose-600">{errors.description}</p>
            ) : (
              <span />
            )}
            <span className="text-xs text-slate-400 tabular-nums">{description.length}</span>
          </div>
        </div>

        {/* Row 5: Subject */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            <span className="text-rose-500 mr-1">*</span>Subject
          </label>
          <div className="relative">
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
                'w-full h-10 pl-3 pr-16 rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                errors.subject ? 'border-rose-500' : 'border-slate-200'
              )}
            />
            <span className="absolute right-3 top-2.5 text-xs text-slate-400 tabular-nums pointer-events-none">
              {subject.length} / 75
            </span>
          </div>
          {errors.subject && (
            <p className="mt-1 text-xs text-rose-600">{errors.subject}</p>
          )}
        </div>

        {/* Row 6: Document Upload Bar */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Document</label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            onChange={(e) => {
              handleFilesSelected(e.target.files)
              e.target.value = ''
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full h-10 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-slate-500" />
            <span>Upload File</span>
          </button>

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {attachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700"
                >
                  <Paperclip className="w-3 h-3 text-slate-400" />
                  <span className="truncate max-w-[180px]">{file.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== file.id))
                    }
                    className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Row 7: Test field */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            <span className="text-rose-500 mr-1">*</span>Test field
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Test field"
              value={testField}
              onChange={(e) => {
                setTestField(e.target.value)
                setErrors((prev) => ({ ...prev, testField: '' }))
              }}
              className={cn(
                'w-full h-10 pl-3 pr-10 rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                errors.testField ? 'border-rose-500' : 'border-slate-200'
              )}
            />
            <span className="absolute right-3 top-2.5 text-xs text-slate-400 tabular-nums pointer-events-none">
              {testField.length}
            </span>
          </div>
          {errors.testField && (
            <p className="mt-1 text-xs text-rose-600">{errors.testField}</p>
          )}
        </div>

        {/* Row 8: dept */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">dept</label>
          <input
            type="text"
            placeholder="dev"
            value={subDept}
            onChange={(e) => setSubDept(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </form>
    </Modal>
  )
}
