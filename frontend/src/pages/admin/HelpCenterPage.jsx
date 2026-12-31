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
    <div className="stack-xl">
      <div className="page-header-center">
        <div>
          <h1 className="page-title-small">ASKEVA Platform Support</h1>
          <p className="page-subtitle-dark">
            Raise and track software support requests directly with the ASKEVA Platform Support team.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setRaiseOpen(true)}>
          Raise Platform Support Ticket
        </Button>
      </div>

      {/* Filters above Your ASKEVA Software Support Tickets (Change 57) */}
      <div className="toolbar-compact">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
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
          className="filter-select"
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
          className="filter-select"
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
          className="filter-select"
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
            className="help-center-clear-filters-button"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="table-card">
        <div className="help-center-askeva-software-support-bar">
          <div className="card-title-row">
            <Headphones className="icon-md-primary" />
            <span>Your ASKEVA Software Support Tickets ({myPlatformTickets.length})</span>
          </div>
          <div className="help-center-block">
            <Search className="search-icon" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your platform support tickets..."
              className="search-input"
            />
          </div>
        </div>
        {myPlatformTickets.length === 0 ? (
          <div className="empty-message">
            No ASKEVA Platform Support tickets match your filters.
          </div>
        ) : (
          <div className="table-body">
            {myPlatformTickets.map((tk) => {
              const meta = ticketMeta[tk.id] || {}
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setSelectedTicketId(tk.id)}
                  className="help-center-selected-ticket-id-button"
                >
                  <div className="stack-tight">
                    <div className="row">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <span className="card-title-soft">{tk.subject}</span>
                    </div>
                    <div className="text-muted">
                      Category: {tk.category || 'Software Issue'}
                      {meta.subcategory ? ` (${meta.subcategory})` : ''} · Assigned:{' '}
                      {tk.assignedEmployee || 'Pending'} · {tk.createdAt}
                    </div>
                  </div>
                  <div className="row">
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
        <form onSubmit={handleCreate} className="stack-md">
          <Input
            label="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="e.g., Unable to configure WhatsApp webhook"
            required
          />
          <div className="three-column-grid-tight">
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
          <div className="stack-xs">
            <label className="field-label-flat">
              Attachments (Screenshots, Screen Recordings, Error Logs · Max 10 MB)
            </label>
            <label className="help-center-attach-png-jpg-field-label">
              <Paperclip className="icon-md-primary" />
              <span>Attach PNG, JPG, WEBP, MP4, WEBM, LOG, TXT, or JSON</span>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,.log,.txt,.json"
                onChange={handleAttachmentSelect}
                className="is-hidden"
              />
            </label>
            {attachError && <div className="error-text">{attachError}</div>}
            {attachments.length > 0 && (
              <div className="field-stack">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="help-center-name-panel"
                  >
                    <span className="help-center-name-label">
                      {att.name} ({att.sizeKb} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                      className="delete-button"
                    >
                      <X className="icon-sm" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="form-actions">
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
            <div className="stack-md">
              {/* Lifecycle Stepper (Change 56) */}
              <div className="help-center-panel">
                {LIFECYCLE_STATUSES.map((st, idx) => (
                  <div key={st} className="stack-tight">
                    <div
                      className={cn(
                        'help-center-block-2',
                        idx <= stepIdx ? 'bar-primary' : 'bar-neutral'
                      )}
                    />
                    <div
                      className={cn(
                        'help-center-st-text',
                        idx <= stepIdx ? 'text-strong' : 'text-faint'
                      )}
                    >
                      {st}
                    </div>
                  </div>
                ))}
              </div>

              {meta.attachments?.length > 0 && (
                <div className="chip-list">
                  {meta.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.dataUrl}
                      download={att.name}
                      className="help-center-name-link"
                    >
                      <FileText className="icon-sm" />
                      {att.name}
                    </a>
                  ))}
                </div>
              )}

              {/* Conversation History (Change 55) */}
              <div className="help-center-conversation-history-panel">
                <div className="help-center-conversation-history-row">
                  <MessageSquare className="icon-sm-primary" />
                  Conversation History
                </div>
                {visibleMessages.length === 0 ? (
                  <p className="text-small-muted">No messages yet.</p>
                ) : (
                  visibleMessages.map((m) => (
                    <div key={m.id} className="help-center-sender-card">
                      <div className="help-center-sender-bar">
                        <strong className="text-title">{m.sender}</strong>
                        <span>{m.createdAt}</span>
                      </div>
                      <div className="text-body">{m.body}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Resolution Confirmation & Reopen + Rating (Change 58) */}
              {selectedTicket.status === 'Resolved' && (
                <div className="help-center-support-marked-ticket-panel">
                  <div className="help-center-support-marked-ticket-text">
                    Support marked this ticket as Resolved. Confirm resolution or reopen if the issue persists.
                  </div>
                  <div className="row-sm">
                    <span className="help-center-rate-support-label">Rate Support:</span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRatingValue(n)}
                        className="clickable"
                      >
                        <Star
                          className={cn(
                            'icon-md',
                            n <= ratingValue ? 'star-filled' : 'text-pale'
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
                  <div className="chip-list">
                    <Button
                      size="sm"
                      leftIcon={<CheckCircle2 className="icon-sm" />}
                      onClick={handleConfirmResolution}
                    >
                      Confirm Resolution &amp; Close
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<RotateCcw className="icon-sm" />}
                      onClick={handleReopenTicket}
                    >
                      Reopen Ticket
                    </Button>
                  </div>
                </div>
              )}

              {selectedTicket.status === 'Closed' && meta.feedbackRating && (
                <div className="help-center-closed-rating-panel">
                  <span>
                    Closed · Your Rating: <strong>{meta.feedbackRating}/5</strong>
                    {meta.feedbackComment ? ` — "${meta.feedbackComment}"` : ''}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    leftIcon={<RotateCcw className="icon-sm" />}
                    onClick={handleReopenTicket}
                  >
                    Reopen
                  </Button>
                </div>
              )}

              {/* Provide Additional Info (Change 55) */}
              {selectedTicket.status !== 'Closed' && (
                <form onSubmit={handleSendReply} className="row">
                  <Input
                    placeholder="Provide additional information or reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <Button type="submit" leftIcon={<Send className="icon-sm" />} className="keep-size">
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
