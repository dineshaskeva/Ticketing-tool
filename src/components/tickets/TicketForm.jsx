import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Check, Clock, Search, ShieldAlert, Zap } from 'lucide-react'
import { Button, FileDropzone, Input, Select, Textarea } from '@/components/ui'
import { CATEGORIES, SOURCES, SOURCE_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useUserStore } from '@/store/userStore'
import { cn } from '@/utils/cn'
import { SLA_LABEL } from '@/utils/sla'

const PRIORITY_CARDS = [
  {
    value: 'high',
    label: 'High',
    sla: SLA_LABEL.high,
    desc: 'Production outage or urgent blocker',
    icon: ShieldAlert,
    activeRing: 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-200',
    badgeClass: 'text-rose-700 bg-rose-100',
  },
  {
    value: 'medium',
    label: 'Medium',
    sla: SLA_LABEL.medium,
    desc: 'Degraded workflow with workaround',
    icon: Zap,
    activeRing: 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-200',
    badgeClass: 'text-amber-700 bg-amber-100',
  },
  {
    value: 'low',
    label: 'Low',
    sla: SLA_LABEL.low,
    desc: 'General query or enhancement',
    icon: Clock,
    activeRing: 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-200',
    badgeClass: 'text-slate-700 bg-slate-100',
  },
]

export function TicketForm({ mode = 'customer', onSuccess, onCancel }) {
  const currentUser = useAuthStore((s) => s.currentUser)
  const users = useUserStore((s) => s.users)
  const createTicket = useTicketStore((s) => s.createTicket)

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

  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('Bug')
  const [requestedPriority, setRequestedPriority] = useState('medium')
  const [description, setDescription] = useState('')
  const [attachments, setAttachments] = useState([])
  const [source, setSource] = useState(mode === 'customer' ? 'web' : 'phone')
  const [customerId, setCustomerId] = useState(
    mode === 'customer' ? currentUser?.id || '' : companyCustomers[0]?.id || ''
  )
  const [customerSearch, setCustomerSearch] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    if (mode === 'customer' && currentUser?.id) {
      setCustomerId(currentUser.id)
    } else if (mode === 'staff' && !customerId && companyCustomers[0]?.id) {
      setCustomerId(companyCustomers[0].id)
    }
  }, [mode, currentUser?.id, companyCustomers, customerId])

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
    if (!title.trim() || title.trim().length < 4) {
      next.title = 'Please enter a concise summary (at least 4 characters).'
    }
    if (!description.trim() || description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters so our team can assist faster.'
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
        description,
        category,
        requestedPriority,
        source: mode === 'customer' ? 'web' : source,
        customerId: mode === 'customer' ? currentUser.id : customerId,
        companyId: currentUser.companyId,
        createdBy: currentUser.id,
        attachments,
      })
      setSubmitting(false)
      onSuccess?.(created)
    }, 600)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {mode === 'staff' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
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

          <Select
            label="Ticket Source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            options={SOURCES.map((s) => ({ value: s, label: SOURCE_LABELS[s] }))}
            hint="Channel through which customer contacted support"
            required
          />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2">
          <Input
            label="Ticket Title"
            placeholder="e.g., Payment webhook timing out with 502 error"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            required
          />
        </div>
        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={CATEGORIES}
          required
        />
      </div>

      {/* Priority 3 selectable cards */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-700">
          {mode === 'customer' ? 'Requested Priority' : 'Priority'} <span className="text-rose-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {PRIORITY_CARDS.map((card) => {
            const Icon = card.icon
            const selected = requestedPriority === card.value
            return (
              <button
                key={card.value}
                type="button"
                onClick={() => setRequestedPriority(card.value)}
                aria-pressed={selected}
                className={cn(
                  'text-left p-3.5 rounded-xl border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                  selected
                    ? card.activeRing
                    : 'border-slate-200 bg-white hover:border-slate-300'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Icon className="w-4 h-4 text-slate-600" />
                    {card.label}
                  </span>
                  {selected && (
                    <span className="w-5 h-5 rounded-full bg-brand-600 text-white flex items-center justify-center">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className={cn('inline-block mt-2 px-2 py-0.5 rounded text-[11px] font-medium', card.badgeClass)}>
                  SLA: {card.sla}
                </div>
                <p className="text-xs text-slate-500 mt-1.5">{card.desc}</p>
              </button>
            )
          })}
        </div>
      </div>

      <Textarea
        label="Description"
        placeholder="Describe what happened, steps to reproduce, and any impact..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        error={errors.description}
        hint={`${description.trim().length} / 10+ characters minimum`}
        rows={4}
        required
      />

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Attachments (Optional)</label>
        <FileDropzone files={attachments} onChange={setAttachments} maxFiles={3} />
      </div>

      {Object.keys(errors).length > 0 && (
        <div className="flex items-center gap-2 text-xs text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Please fix the highlighted fields before submitting.</span>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
        {onCancel && (
          <Button variant="secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting} size="lg">
          {mode === 'customer' ? 'Submit Support Ticket' : 'Create Ticket'}
        </Button>
      </div>
    </form>
  )
}
