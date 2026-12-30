import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  FileText,
  Headphones,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react'
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/ui'
import { useAuthStore } from '@/store/authStore'
import { usePlatformStore } from '@/store/platformStore'
import { useToastStore } from '@/store/toastStore'
import { cn } from '@/utils/helpers/cn'

const SUBCATEGORIES = {
  'Software Issue': ['UI / Rendering Bug', 'API / Webhook Error', 'Performance / Slowdown', 'Other'],
  'Channel Configuration': ['WhatsApp', 'Email / SMTP', 'Jira Integration', 'Webhook Routing'],
  'Billing & Subscription': ['Invoice / GST', 'Plan Upgrade', 'Payment Proof', 'Refund / Adjustment'],
  'Account Access': ['Login / SSO', 'Permissions / Roles', '2FA / Security'],
}

const LIFECYCLE_STATUSES = ['Open', 'In Progress', 'Waiting for Customer', 'Resolved', 'Closed']

const ALLOWED_ATTACHMENT_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.mp4', '.webm', '.log', '.txt', '.json']
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

const META_STORAGE_KEY = 'askeva-support-ticket-meta-v1'

function loadTicketMeta() {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function HelpCenterPage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const tenants = usePlatformStore((s) => s.tenants)
  const supportTickets = usePlatformStore((s) => s.supportTickets)
  const addSupportTicket = usePlatformStore((s) => s.addSupportTicket)
  const addSupportTicketReply = usePlatformStore((s) => s.addSupportTicketReply)
  const updateSupportTicketStatus = usePlatformStore((s) => s.updateSupportTicketStatus)
  const addToast = useToastStore((s) => s.addToast)

  // Filters (Change 57)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')

  // Raise Ticket Modal (Changes 53 & 54)
  const [raiseOpen, setRaiseOpen] = useState(false)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('Software Issue')
  const [subcategory, setSubcategory] = useState(SUBCATEGORIES['Software Issue'][0])
  const [priority, setPriority] = useState('MEDIUM')
  const [description, setDescription] = useState('')
  const [attachments, setAttachments] = useState([])
  const [attachError, setAttachError] = useState('')

  // Detail Modal (Changes 55, 56, 58)
  const [selectedTicketId, setSelectedTicketId] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [ratingValue, setRatingValue] = useState(5)
  const [ratingComment, setRatingComment] = useState('')
  const [ticketMeta, setTicketMeta] = useState(loadTicketMeta)

  const saveMeta = (id, patch) => {
    setTicketMeta((prev) => {
      const next = { ...prev, [id]: { ...(prev[id] || {}), ...patch } }
      try {
        localStorage.setItem(META_STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  const tenant = useMemo(
    () => tenants.find((t) => t.id === currentUser?.companyId) || null,
    [tenants, currentUser?.companyId]
  )

  const myPlatformTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return supportTickets.filter((tk) => {
      if (tk.tenantId !== currentUser?.companyId) return false
      if (statusFilter !== 'all' && tk.status !== statusFilter) return false
      if (categoryFilter !== 'all' && (tk.category || 'Software Issue') !== categoryFilter) return false
      if (priorityFilter !== 'all' && tk.priority !== priorityFilter) return false
      if (dateFilter && tk.createdAt && !String(tk.createdAt).startsWith(dateFilter)) return false
      if (!q) return true
      return (
        tk.id.toLowerCase().includes(q) ||
        tk.subject.toLowerCase().includes(q) ||
        (tk.description || '').toLowerCase().includes(q)
      )
    })
  }, [supportTickets, currentUser?.companyId, search, statusFilter, categoryFilter, priorityFilter, dateFilter])

  const selectedTicket = useMemo(
    () => supportTickets.find((t) => t.id === selectedTicketId) || null,
    [supportTickets, selectedTicketId]
  )

  const handleAttachmentSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setAttachError('')
    files.forEach((file) => {
      const ext = `.${file.name.split('.').pop()?.toLowerCase() || ''}`
      if (!ALLOWED_ATTACHMENT_EXTS.includes(ext)) {
        setAttachError(
          `Unsupported file "${file.name}". Allowed: PNG, JPG, WEBP, MP4, WEBM, LOG, TXT, JSON.`
        )
        return
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setAttachError(`"${file.name}" exceeds 10 MB size limit.`)
        return
      }
      const reader = new FileReader()
      reader.onload = () => {
        setAttachments((prev) => [
          ...prev,
          {
            id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            type: file.type,
            sizeKb: Math.max(1, Math.round(file.size / 1024)),
            dataUrl: String(reader.result || ''),
          },
        ])
      }
      reader.readAsDataURL(file)
    })
    e.target.value = ''
  }

  const handleCreate = (e) => {
    e.preventDefault()
    if (!subject.trim()) return
    const prevIds = new Set(supportTickets.map((t) => t.id))
    addSupportTicket({
      tenantId: currentUser?.companyId,
      business: tenant?.name || 'Organization',
      subject,
      description: subcategory ? `[${subcategory}] ${description}` : description,
      category,
      requestedBy: currentUser?.name || 'Business Owner',
      priority,
    })
    const created = usePlatformStore.getState().supportTickets.find((t) => !prevIds.has(t.id))
    if (created) {
      saveMeta(created.id, { subcategory, attachments })
    }
    setSubject('')
    setDescription('')
    setAttachments([])
    setAttachError('')
    setRaiseOpen(false)
  }

  const handleSendReply = (e) => {
    e.preventDefault()
    if (!selectedTicket || !replyText.trim()) return
    addSupportTicketReply(
      selectedTicket.id,
      replyText.trim(),
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    )
    if (selectedTicket.status === 'Waiting for Customer') {
      updateSupportTicketStatus(selectedTicket.id, 'In Progress')
    }
    setReplyText('')
    addToast({ title: 'Reply sent', message: `Added update to ${selectedTicket.id}.`, type: 'success' })
  }

  const handleConfirmResolution = () => {
    if (!selectedTicket) return
    updateSupportTicketStatus(selectedTicket.id, 'Closed')
    saveMeta(selectedTicket.id, {
      feedbackRating: ratingValue,
      feedbackComment: ratingComment.trim(),
      confirmedAt: new Date().toISOString(),
    })
    addSupportTicketReply(
      selectedTicket.id,
      `Resolution confirmed by customer (${ratingValue}/5 stars)${
        ratingComment.trim() ? `: ${ratingComment.trim()}` : '.'
      }`,
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    )
    setRatingComment('')
    addToast({ title: 'Ticket Closed', message: 'Thank you for your feedback!', type: 'success' })
  }

  const handleReopenTicket = () => {
    if (!selectedTicket) return
    updateSupportTicketStatus(selectedTicket.id, 'Open')
    addSupportTicketReply(
      selectedTicket.id,
      'Customer reopened the ticket for further assistance.',
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    )
    addToast({ title: 'Ticket Reopened', message: `${selectedTicket.id} is now Open.`, type: 'info' })
  }

  const statusTone = (status) => {
    if (status === 'Resolved') return 'emerald'
    if (status === 'Closed') return 'slate'
    if (status === 'In Progress') return 'indigo'
    if (status === 'Waiting for Customer') return 'purple'
    return 'amber'
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">ASKEVA Platform Support</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Raise and track software support requests directly with the ASKEVA Platform Support team.
          </p>
        </div>
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => setRaiseOpen(true)}>
          Raise Platform Support Ticket
        </Button>
      </div>

      {/* Filters above Your ASKEVA Software Support Tickets (Change 57) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-3.5 flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
        >
          <option value="all">All Statuses</option>
          {LIFECYCLE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
        >
          <option value="all">All Categories</option>
          {Object.keys(SUBCATEGORIES).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
        >
          <option value="all">All Priorities</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </select>
        <input
          type="date"
          aria-label="Filter by submission date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-700"
        />
        {(statusFilter !== 'all' || categoryFilter !== 'all' || priorityFilter !== 'all' || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all')
              setCategoryFilter('all')
              setPriorityFilter('all')
              setDateFilter('')
            }}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer ml-auto"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Headphones className="w-4 h-4 text-brand-600" />
            <span>Your ASKEVA Software Support Tickets ({myPlatformTickets.length})</span>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your platform support tickets..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>
        {myPlatformTickets.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No ASKEVA Platform Support tickets match your filters.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {myPlatformTickets.map((tk) => {
              const meta = ticketMeta[tk.id] || {}
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setSelectedTicketId(tk.id)}
                  className="w-full text-left px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-700">{tk.id}</span>
                      <span className="font-semibold text-slate-900 text-sm">{tk.subject}</span>
                    </div>
                    <div className="text-slate-500">
                      Category: {tk.category || 'Software Issue'}
                      {meta.subcategory ? ` (${meta.subcategory})` : ''} · Assigned:{' '}
                      {tk.assignedEmployee || 'Pending'} · {tk.createdAt}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={tk.priority === 'HIGH' ? 'rose' : tk.priority === 'MEDIUM' ? 'amber' : 'sky'}>
                      {tk.priority}
                    </Badge>
                    <Badge tone={statusTone(tk.status)}>{tk.status}</Badge>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Raise Platform Support Ticket Modal (Changes 53 & 54) */}
      <Modal
        open={raiseOpen}
        onClose={() => setRaiseOpen(false)}
        title="Raise ASKEVA Platform Support Ticket"
        description="Submit a software issue or configuration request to the ASKEVA Platform Support team."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Unable to configure WhatsApp webhook"
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Category"
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value
                setCategory(nextCat)
                setSubcategory(SUBCATEGORIES[nextCat]?.[0] || '')
              }}
              options={Object.keys(SUBCATEGORIES).map((c) => ({ value: c, label: c }))}
            />
            <Select
              label="Subcategory"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              options={(SUBCATEGORIES[category] || []).map((sc) => ({ value: sc, label: sc }))}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              options={[
                { value: 'HIGH', label: 'HIGH' },
                { value: 'MEDIUM', label: 'MEDIUM' },
                { value: 'LOW', label: 'LOW' },
              ]}
            />
          </div>
          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the ASKEVA Ticketing Tool issue..."
            rows={3}
            required
          />

          {/* File Attachment Support (Change 53) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Attachments (Screenshots, Screen Recordings, Error Logs · Max 10 MB)
            </label>
            <label className="flex items-center justify-center gap-2 h-11 rounded-xl border border-dashed border-slate-300 hover:border-brand-400 bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer">
              <Paperclip className="w-4 h-4 text-brand-600" />
              <span>Attach PNG, JPG, WEBP, MP4, WEBM, LOG, TXT, or JSON</span>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,.log,.txt,.json"
                onChange={handleAttachmentSelect}
                className="hidden"
              />
            </label>
            {attachError && <div className="text-xs text-rose-600">{attachError}</div>}
            {attachments.length > 0 && (
              <div className="space-y-1.5">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="truncate font-medium text-slate-800">
                      {att.name} ({att.sizeKb} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setRaiseOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Submit Ticket</Button>
          </div>
        </form>
      </Modal>

      {/* Support Ticket Detail View Modal (Changes 55, 56, 58) */}
      <Modal
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicketId(null)}
        title={selectedTicket ? `${selectedTicket.id} — ${selectedTicket.subject}` : 'Support Ticket'}
        size="lg"
      >
        {selectedTicket && (() => {
          const meta = ticketMeta[selectedTicket.id] || {}
          const visibleMessages = (selectedTicket.messages || []).filter((m) => !m.isInternal)
          const stepIdx = Math.max(0, LIFECYCLE_STATUSES.indexOf(selectedTicket.status))
          return (
            <div className="space-y-4">
              {/* Lifecycle Stepper (Change 56) */}
              <div className="grid grid-cols-5 gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {LIFECYCLE_STATUSES.map((st, idx) => (
                  <div key={st} className="space-y-1">
                    <div
                      className={cn(
                        'h-1.5 rounded-full',
                        idx <= stepIdx ? 'bg-brand-600' : 'bg-slate-200'
                      )}
                    />
                    <div
                      className={cn(
                        'text-[10px] font-semibold truncate',
                        idx <= stepIdx ? 'text-slate-900' : 'text-slate-400'
                      )}
                    >
                      {st}
                    </div>
                  </div>
                ))}
              </div>

              {meta.attachments?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {meta.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.dataUrl}
                      download={att.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700 hover:bg-slate-200"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      {att.name}
                    </a>
                  ))}
                </div>
              )}

              {/* Conversation History (Change 55) */}
              <div className="space-y-2 max-h-60 overflow-y-auto p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5 mb-1">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-600" />
                  Conversation History
                </div>
                {visibleMessages.length === 0 ? (
                  <p className="text-xs text-slate-500">No messages yet.</p>
                ) : (
                  visibleMessages.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <strong className="text-slate-800">{m.sender}</strong>
                        <span>{m.createdAt}</span>
                      </div>
                      <div className="text-slate-700">{m.body}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Resolution Confirmation & Reopen + Rating (Change 58) */}
              {selectedTicket.status === 'Resolved' && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                  <div className="text-xs font-bold text-emerald-900">
                    Support marked this ticket as Resolved. Confirm resolution or reopen if the issue persists.
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-emerald-800 mr-1">Rate Support:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRatingValue(n)}
                        className="cursor-pointer"
                      >
                        <Star
                          className={cn(
                            'w-4 h-4',
                            n <= ratingValue ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          )}
                        />
                      </button>
                    ))}
                  </div>
                  <Input
                    placeholder="Optional feedback comment..."
                    value={ratingComment}
                    onChange={(e) => setRatingComment(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={handleConfirmResolution}
                    >
                      Confirm Resolution &amp; Close
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                      onClick={handleReopenTicket}
                    >
                      Reopen Ticket
                    </Button>
                  </div>
                </div>
              )}

              {selectedTicket.status === 'Closed' && meta.feedbackRating && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between">
                  <span>
                    Closed · Your Rating: <strong>{meta.feedbackRating}/5</strong>
                    {meta.feedbackComment ? ` — "${meta.feedbackComment}"` : ''}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={handleReopenTicket}
                  >
                    Reopen
                  </Button>
                </div>
              )}

              {/* Provide Additional Info (Change 55) */}
              {selectedTicket.status !== 'Closed' && (
                <form onSubmit={handleSendReply} className="flex items-center gap-2">
                  <Input
                    placeholder="Provide additional information or reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <Button type="submit" leftIcon={<Send className="w-3.5 h-3.5" />} className="shrink-0">
                    Send
                  </Button>
                </form>
              )}
            </div>
          )
        })()}
      </Modal>
    </div>
  )
}
