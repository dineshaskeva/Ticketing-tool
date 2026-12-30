import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, Paperclip, Save, Upload, X } from 'lucide-react'
import { Button, CreatableSelect, Modal, Select } from '@/components/ui'
import { isAgentRole, normalizeRole } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/helpers/cn'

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
  const tickets = useTicketStore((s) => s.tickets)
  const createTicket = useTicketStore((s) => s.createTicket)
  const addToast = useToastStore((s) => s.addToast)

  const companyId = currentUser?.companyId || 'comp-nexora'
  const draftStorageKey = `askeva-ticket-draft-${companyId}-${currentUser?.id || 'anon'}`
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
    addToast({ title: 'Draft discarded', message: 'Cleared saved ticket draft.', type: 'info' })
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
      addToast({
        title: 'Draft saved',
        message: 'You can resume this ticket anytime from Create Ticket.',
        type: 'success',
      })
      onClose?.()
    } catch {
      addToast({ title: 'Could not save draft', message: 'Storage quota exceeded.', type: 'error' })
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
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={submitting}>
            Cancel
          </Button>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              leftIcon={<Save className="w-3.5 h-3.5" />}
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
      <form id="create-new-ticket-modal-form" onSubmit={handleSubmit} className="space-y-4">
        {hasRestoredDraft && (
          <div className="rounded-xl bg-brand-50 border border-brand-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-brand-800">
            <span>Restored your saved ticket draft.</span>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Discard Draft
            </button>
          </div>
        )}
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
          <div className="relative">
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              <span className="text-rose-500 mr-1">*</span>Customer Name
            </label>
            <input
              type="text"
              placeholder="Enter customer name"
              value={customerName}
              onFocus={() => setShowCustomerSuggestions(true)}
              onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 150)}
              onChange={(e) => handleCustomerNameChange(e.target.value)}
              className={cn(
                'w-full h-10 px-3 rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                errors.customerName ? 'border-rose-500' : 'border-slate-200'
              )}
            />
            {showCustomerSuggestions && customerSuggestions.length > 0 && (
              <div className="absolute z-30 left-0 right-0 mt-1 rounded-xl border border-slate-200 bg-white shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                {customerSuggestions.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      applyCustomerRecord(c)
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-brand-50/60 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {c.phone || c.email} {c.organization ? `· ${c.organization}` : ''}
                    </div>
                  </button>
                ))}
              </div>
            )}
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
                onChange={(e) => handleMobileNumberChange(e.target.value)}
                className={cn(
                  'w-full h-10 px-3 rounded-r-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500',
                  errors.mobileNumber ? 'border-rose-500' : 'border-slate-200'
                )}
              />
            </div>
            {mobileMatchedCustomer && (
              <p className="mt-1 text-xs text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Linked customer: {mobileMatchedCustomer.name}
                {mobileMatchedCustomer.organization ? ` (${mobileMatchedCustomer.organization})` : ''}
              </p>
            )}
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
          {similarOpenTickets.length > 0 && (
            <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Possible duplicate open ticket(s) found:
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-800">
                {similarOpenTickets.map((tk) => (
                  <li key={tk.id}>
                    <span className="font-mono font-semibold">{tk.id}</span> — {tk.title} ({tk.status})
                  </li>
                ))}
              </ul>
            </div>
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
