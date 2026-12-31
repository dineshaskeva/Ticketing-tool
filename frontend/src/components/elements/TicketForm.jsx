import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, BookOpen, Search } from 'lucide-react'
import { Badge, Button, CreatableSelect, FileDropzone, Input, Modal, Select, Textarea } from '@/components/elements'
import { CATEGORIES, SOURCES, SOURCE_LABELS } from '@/services/ticketService'
import { useDispatch, useSelector, useStore } from 'react-redux'
import { addCategory, addDepartment, selectTicketSettings } from '@/redux/slices/financeSlice'
import { createTicket } from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { getClassificationOptions, getPriorityDropdownOptions } from '@/utils/entities/ticketUtils'

const PRIORITY_DROPDOWN_OPTIONS = getPriorityDropdownOptions()

const CLASSIFICATION_OPTIONS = getClassificationOptions()

export function TicketForm({ mode = 'customer', onSuccess, onCancel }) {
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const users = useSelector((s) => s.users.users)
  const kbArticles = useSelector((s) => s.users.kbArticles)
  const ticketSettingsMap = useSelector((s) => s.finance.ticketSettings)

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
    () => selectTicketSettings(store.getState(), companyId),
    // oxlint-disable-next-line react/exhaustive-deps
    [companyId, ticketSettingsMap, store]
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
      const created = dispatch(createTicket({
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
      }))
      setSubmitting(false)
      onSuccess?.(created)
    }, 500)
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="stack-xl">
        {mode === 'staff' && (
          <div className="stack-md rounded-3-border p-5-bg-surface">
            <h2 className="text-body bold text-strong-2">Customer Lookup</h2>
            <div className="grid-1 gap-4 form-grid-wide">
              <div className="stack-xs">
                <label className="text-body block medium text-body-2">
                  Customer (On Behalf Of) <span className="required-mark">*</span>
                </label>
                <div className="anchor">
                  <Search className="icon-sm text-faint pointer-events-none absolute-left-3 ticket-form-search-icon" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder="Filter customer by name or org..."
                    className="input input-sm full-width-pl-8"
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
        <div className="stack-lg card-p-6">
          <h2 className="text-large bold border-bottom-light text-strong-2 pb-3">
            Ticket Information
          </h2>

          {mode === 'customer' && (
            <div className="grid-1 gap-5 ticket-form-grid">
             
            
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

          <div className="grid-1 gap-5 ticket-form-grid">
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
            <div className="stack-sm-tight p-4 rounded-3 ticket-form-suggested-help-articles-panel">
              <div className="row text-small text-semibold gap-2 text-primary-800">
                <BookOpen className="icon-md" />
                <span>Suggested Help Articles (may solve your issue instantly)</span>
              </div>
              <div className="field-stack">
                {suggestedArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => setPreviewArticle(art)}
                    className="row text-small between p-2-5 full-width ticket-form-preview-article-button"
                  >
                    <span className="medium text-ink">{art.title}</span>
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

          <div className="grid-1 gap-5 ticket-form-grid-2">
            <CreatableSelect
              label="Department"
              required
              value={department}
              onChange={setDepartment}
              options={departmentOptions}
              placeholder="Select department"
              addPlaceholder="New department (e.g., Support)"
              addButtonLabel="Add"
              onAddOption={(val) => dispatch(addDepartment(companyId, val))}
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
              onAddOption={(val) => dispatch(addCategory(companyId, val))}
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
        <div className="stack-lg card-p-6">
          <h2 className="text-large bold border-bottom-light text-strong-2 pb-3">
            Additional Information
          </h2>

          <div className="grid-1 gap-5 ticket-form-grid">
            <div>
              <label className="text-body block medium mb-1-5-body">
                Due Date
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="input full-width"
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
        <div className="stack-md card-p-6">
          <h2 className="text-large bold border-bottom-light text-strong-2 pb-3">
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
          <div className="row text-small bg-danger-50 gap-2 text-danger-600 ticket-form-please-fix-highlighted-panel">
            <AlertCircle className="icon-md keep-size" />
            <span>Please fix the highlighted fields before submitting.</span>
          </div>
        )}

        <div className="row justify-end gap-3 pt-2">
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
                dispatch(addToast({
                  title: 'Glad that helped!',
                  message: 'Ticket deflected via Knowledge Base.',
                  type: 'success',
                }))
                onCancel?.()
              }}
            >
              This solved my issue
            </Button>
          </>
        }
      >
        <p className="leading-1-625 text-body-2 pre-line text-body-3">
          {previewArticle?.body}
        </p>
      </Modal>
    </>
  )
}
