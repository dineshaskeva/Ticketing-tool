import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BookOpen, Search } from 'lucide-react'
import { Badge, Button, CreatableSelect, FileDropzone, Input, Modal, Select, Textarea } from '@/components/ui'
import { CATEGORIES, SOURCES, SOURCE_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useFinanceStore } from '@/store/financeStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

const PRIORITY_DROPDOWN_OPTIONS = [
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
  { value: 'critical', label: 'Critical' },
]

const CLASSIFICATION_OPTIONS = [
  { value: 'Questions', label: 'Questions' },
  { value: 'Problem', label: 'Problem' },
  { value: 'Feature', label: 'Feature' },
  { value: 'Others', label: 'Others' },
]

export function TicketForm({ mode = 'customer', onSuccess, onCancel }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const kbArticles = useUserStore((s) => s.kbArticles)
  const ticketSettingsMap = useFinanceStore((s) => s.ticketSettings)
  const getTicketSettings = useFinanceStore((s) => s.getTicketSettings)
  const addDepartment = useFinanceStore((s) => s.addDepartment)
  const addCategory = useFinanceStore((s) => s.addCategory)
  const createTicket = useTicketStore((s) => s.createTicket)
  const addToast = useToastStore((s) => s.addToast)

  const companyId = currentUser?.companyId || 'comp-nexora'

  const companyCustomers = useMemo(
    () =>
      users.filter(
        (u) =>
          u.companyId === currentUser?.companyId &&
          u.role === 'customer' &&
          u.status === 'active'
      ),
    [users, currentUser?.companyId]
  )

  const companyKb = useMemo(
    () => kbArticles.filter((k) => k.companyId === companyId),
    [kbArticles, companyId]
  )

  const settings = useMemo(
    () => getTicketSettings(companyId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getTicketSettings, companyId, ticketSettingsMap]
  )

  const departmentOptions = useMemo(() => {
    const base = settings?.departments?.length
      ? settings.departments
      : ['OH', 'OP', 'Bug', 'Query', 'Feature Request', 'Billing']
    const merged = Array.from(new Set(['OH', 'OP', ...base]))
    return merged.map((d) => ({ value: d, label: d }))
  }, [settings?.departments])

  const categoryOptions = useMemo(() => {
    const base = settings?.categories?.length ? settings.categories : CATEGORIES
    const merged = Array.from(new Set([...CATEGORIES, ...base]))
    return merged.map((c) => ({ value: c, label: c }))
  }, [settings?.categories])

  const [previewArticle, setPreviewArticle] = useState(null)
  const [contactName, setContactName] = useState(currentUser?.name || '')
  const [accountName, setAccountName] = useState(currentUser?.organization || '')
  const [contactEmail, setContactEmail] = useState(currentUser?.email || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [department, setDepartment] = useState('OH')
  const [category, setCategory] = useState('Bug')
  const [productName, setProductName] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [requestedPriority, setRequestedPriority] = useState('medium')
  const [classification, setClassification] = useState('Questions')
  const [attachments, setAttachments] = useState([])
  const [source, setSource] = useState(mode === 'customer' ? 'web' : 'phone')
  const [customerId, setCustomerId] = useState(
    mode === 'customer' ? currentUser?.id || '' : companyCustomers[0]?.id || ''
  )
  const [customerSearch, setCustomerSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  const suggestedArticles = useMemo(() => {
    const q = `${title} ${subject} ${description}`.trim().toLowerCase()
    if (!q || q.length < 3) return []
    const tokens = q.split(/\s+/).filter((w) => w.length > 2)
    if (tokens.length === 0) return []
    return companyKb
      .filter((art) => {
        const hay = `${art.title} ${art.category} ${(art.tags || []).join(' ')} ${art.body}`.toLowerCase()
        return tokens.some((tok) => hay.includes(tok))
      })
      .slice(0, 3)
  }, [title, subject, description, companyKb])

  useEffect(() => {
    if (mode === 'customer' && currentUser?.id) {
      setCustomerId(currentUser.id)
      setContactName((prev) => prev || currentUser.name || '')
      setContactEmail((prev) => prev || currentUser.email || '')
      setPhone((prev) => prev || currentUser.phone || '')
      setAccountName((prev) => prev || currentUser.organization || '')
    } else if (mode === 'staff' && !customerId && companyCustomers[0]?.id) {
      setCustomerId(companyCustomers[0].id)
    }
  }, [mode, currentUser, companyCustomers, customerId])

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return companyCustomers
    return companyCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.organization || '').toLowerCase().includes(q)
    )
  }, [companyCustomers, customerSearch])

  const validate = () => {
    const next = {}
    if (mode === 'customer' && !contactName.trim()) {
      next.contactName = 'Contact name is required.'
    }
    if (!title.trim() || title.trim().length < 4) {
      next.title = 'Subject / Issue title must be at least 4 characters.'
    }
    if (!description.trim() || description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.'
    }
    if (mode === 'staff' && !customerId) {
      next.customerId = 'Please select a customer on whose behalf this ticket is raised.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate() || !currentUser) return

    setSubmitting(true)
    setTimeout(() => {
      const created = createTicket({
        title,
        subject: subject || title,
        department,
        category,
        classification,
        description,
        requestedPriority,
        source,
        dueDate,
        productName,
        customerId: mode === 'customer' ? currentUser.id : customerId,
        customerName: contactName,
        customerPhone: phone,
        customerCompany: accountName,
        contactEmail,
        companyId: currentUser.companyId,
        createdBy: currentUser.id,
        attachments,
      })
      setSubmitting(false)
      onSuccess?.(created)
    }, 500)
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {mode === 'staff' && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Customer Lookup</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">
                  Customer (On Behalf Of) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Filter customer by name or org..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
                <Select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  error={errors.customerId}
                  placeholder="Select customer..."
                  options={filteredCustomers.map((c) => ({
                    value: c.id,
                    label: `${c.name}${c.organization ? ` (${c.organization})` : ''}`,
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        {/* Section 1: Ticket Information (Image 2 reference) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Ticket Information
          </h2>

          {mode === 'customer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
             
            
              <Input
                label="Email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@company.com"
              />
              <Input
                label="Phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <Input
              label="What do you need help with?"
              placeholder="e.g., Service page not working / Webhook 502 error"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              error={errors.title}
              required
            />
            <Input
              label="Subject"
              placeholder="Short subject line"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>

          {/* Live KB Deflection Suggestions */}
          {suggestedArticles.length > 0 && (
            <div className="p-4 rounded-xl bg-brand-50/70 border border-brand-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-800">
                <BookOpen className="w-4 h-4" />
                <span>Suggested Help Articles (may solve your issue instantly)</span>
              </div>
              <div className="space-y-1.5">
                {suggestedArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setPreviewArticle(art)}
                    className="w-full text-left p-2.5 rounded-lg bg-white border border-brand-200/80 hover:border-brand-500 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                  >
                    <span className="font-medium text-ink-900">{art.title}</span>
                    <Badge tone="indigo">{art.category}</Badge>
                  </button>
                ))}
              </div>
            </div>
          )}

          <Textarea
            label="Description"
            placeholder="Describe what happened, expected behavior, and impact..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={errors.description}
            hint={`${description.trim().length} / 10+ characters minimum`}
            rows={4}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <CreatableSelect
              label="Department"
              required
              value={department}
              onChange={setDepartment}
              options={departmentOptions}
              placeholder="Select department"
              addPlaceholder="New department (e.g., Support)"
              addButtonLabel="Add"
              onAddOption={(val) => addDepartment(companyId, val)}
            />

            <CreatableSelect
              label="Category"
              required
              value={category}
              onChange={setCategory}
              options={categoryOptions}
              placeholder="Select category"
              addPlaceholder="New category..."
              addButtonLabel="Add"
              onAddOption={(val) => addCategory(companyId, val)}
            />

            <Input
              label="Product Name"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g., AskEva API"
            />
          </div>
        </div>

        {/* Section 2: Additional Information (Due Date, Language, Priority, Channel, Classifications) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Additional Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Due Date
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

           

            <Select
              label="Priority"
              required
              value={requestedPriority}
              onChange={(e) => setRequestedPriority(e.target.value)}
              options={PRIORITY_DROPDOWN_OPTIONS}
            />

            <Select
              label="Channel"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))}
            />

            <Select
              label="Classifications"
              required
              value={classification}
              onChange={(e) => setClassification(e.target.value)}
              options={CLASSIFICATION_OPTIONS}
            />
          </div>
        </div>

        {/* Section 3: Add Attachment */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Add Attachment
          </h2>
          <FileDropzone
            files={attachments}
            onChange={setAttachments}
            maxFiles={3}
            accept="image/*,.pdf"
            helperText="Upload screenshots (PNG, JPG, WEBP) or PDF documents (up to 3 files)"
          />
        </div>

        {Object.keys(errors).length > 0 && (
          <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Please fix the highlighted fields before submitting.</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel} disabled={submitting}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={submitting} size="lg">
            Create Ticket
          </Button>
        </div>
      </form>

      <Modal
        open={Boolean(previewArticle)}
        onClose={() => setPreviewArticle(null)}
        title={previewArticle?.title || 'Knowledge Base'}
        description={previewArticle ? `${previewArticle.category} • ${previewArticle.readTime}` : ''}
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewArticle(null)}>
              Still need a ticket
            </Button>
            <Button
              onClick={() => {
                setPreviewArticle(null)
                addToast({
                  title: 'Glad that helped!',
                  message: 'Ticket deflected via Knowledge Base.',
                  type: 'success',
                })
                onCancel?.()
              }}
            >
              This solved my issue
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
          {previewArticle?.body}
        </p>
      </Modal>
    </>
  )
}
