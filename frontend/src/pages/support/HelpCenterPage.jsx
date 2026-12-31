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
import { Badge, Button, Input, Modal, Select, Textarea } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  addSupportTicket,
  addSupportTicketReply,
  updateSupportTicketStatus,
} from '@/redux/slices/platformSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import {
  getAllowedAttachmentExts,
  getSupportLifecycleStatuses,
  getSupportSubcategories,
} from '@/utils/entities/helpCenterUtils'

const SUBCATEGORIES = getSupportSubcategories()

const LIFECYCLE_STATUSES = getSupportLifecycleStatuses()

const ALLOWED_ATTACHMENT_EXTS = getAllowedAttachmentExts()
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
  const dispatch = useDispatch()
  const store = useStore()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tenants = useSelector((s) => s.platform.tenants)
  const supportTickets = useSelector((s) => s.platform.supportTickets)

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
    dispatch(addSupportTicket({
      tenantId: currentUser?.companyId,
      business: tenant?.name || 'Organization',
      subject,
      description: subcategory ? `[${subcategory}] ${description}` : description,
      category,
      requestedBy: currentUser?.name || 'Business Owner',
      priority,
    }))
    const created = store.getState().platform.supportTickets.find((t) => !prevIds.has(t.id))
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
    dispatch(addSupportTicketReply(
      selectedTicket.id,
      replyText.trim(),
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    ))
    if (selectedTicket.status === 'Waiting for Customer') {
      dispatch(updateSupportTicketStatus(selectedTicket.id, 'In Progress'))
    }
    setReplyText('')
    dispatch(addToast({ title: 'Reply sent', message: `Added update to ${selectedTicket.id}.`, type: 'success' }))
  }

  const handleConfirmResolution = () => {
    if (!selectedTicket) return
    dispatch(updateSupportTicketStatus(selectedTicket.id, 'Closed'))
    saveMeta(selectedTicket.id, {
      feedbackRating: ratingValue,
      feedbackComment: ratingComment.trim(),
      confirmedAt: new Date().toISOString(),
    })
    dispatch(addSupportTicketReply(
      selectedTicket.id,
      `Resolution confirmed by customer (${ratingValue}/5 stars)${
        ratingComment.trim() ? `: ${ratingComment.trim()}` : '.'
      }`,
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    ))
    setRatingComment('')
    dispatch(addToast({ title: 'Ticket Closed', message: 'Thank you for your feedback!', type: 'success' }))
  }

  const handleReopenTicket = () => {
    if (!selectedTicket) return
    dispatch(updateSupportTicketStatus(selectedTicket.id, 'Open'))
    dispatch(addSupportTicketReply(
      selectedTicket.id,
      'Customer reopened the ticket for further assistance.',
      `${currentUser?.name || 'Business Owner'} (Business Owner)`,
      false
    ))
    dispatch(addToast({ title: 'Ticket Reopened', message: `${selectedTicket.id} is now Open.`, type: 'info' }))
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
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">ASKEVA Platform Support</h1>
          <p className="text-body mt-0-5-secondary">
            Raise and track software support requests directly with the ASKEVA Platform Support team.
          </p>
        </div>
        <Button leftIcon={<Plus className="icon-md" />} onClick={() => setRaiseOpen(true)}>
          Raise Platform Support Ticket
        </Button>
      </div>

      {/* Filters above Your ASKEVA Software Support Tickets (Change 57) */}
      <div className="row toolbar-box wrap-gap-2-5">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input input-sm"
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
          className="input input-sm"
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
          className="input input-sm"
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
          className="input input-sm"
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
            className="text-small medium clickable text-danger-600 push-right help-center-clear-filters-button"
          >
            Clear Filters
          </button>
        )}
      </div>

      <div className="table-card">
        <div className="row border-bottom between gap-3 p-4 help-center-askeva-software-support-bar">
          <div className="row text-body gap-2-bold-strong">
            <Headphones className="icon-md text-primary" />
            <span>Your ASKEVA Software Support Tickets ({myPlatformTickets.length})</span>
          </div>
          <div className="relative-full-width help-center-block">
            <Search className="icon-md text-faint pointer-events-none absolute-left-3 top-2-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your platform support tickets..."
              className="input input-sm full-width-pl-9"
            />
          </div>
        </div>
        {myPlatformTickets.length === 0 ? (
          <div className="text-center-muted text-small empty-message">
            No ASKEVA Platform Support tickets match your filters.
          </div>
        ) : (
          <div className="divided-list text-small">
            {myPlatformTickets.map((tk) => {
              const meta = ticketMeta[tk.id] || {}
              return (
                <button
                  key={tk.id}
                  type="button"
                  onClick={() => setSelectedTicketId(tk.id)}
                  className="row hover-bg-surface-muted-70 between gap-4 full-width help-center-selected-ticket-id-button"
                >
                  <div className="stack-tight">
                    <div className="row gap-2">
                      <span className="text-bold-primary-dark">{tk.id}</span>
                      <span className="card-title-soft">{tk.subject}</span>
                    </div>
                    <div className="text-muted">
                      Category: {tk.category || 'Software Issue'}
                      {meta.subcategory ? ` (${meta.subcategory})` : ''} · Assigned:{' '}
                      {tk.assignedEmployee || 'Pending'} · {tk.createdAt}
                    </div>
                  </div>
                  <div className="row gap-2">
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
          <div className="grid-1 gap-3 three-column-grid-tight">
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
            <label className="text-small block text-semibold text-body-2">
              Attachments (Screenshots, Screen Recordings, Error Logs · Max 10 MB)
            </label>
            <label className="row text-small medium bg-surface-muted-body clickable help-center-attach-png-jpg-field-label">
              <Paperclip className="icon-md text-primary" />
              <span>Attach PNG, JPG, WEBP, MP4, WEBM, LOG, TXT, or JSON</span>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.mp4,.webm,.log,.txt,.json"
                onChange={handleAttachmentSelect}
                className="is-hidden"
              />
            </label>
            {attachError && <div className="text-small text-danger-600">{attachError}</div>}
            {attachments.length > 0 && (
              <div className="field-stack">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="row text-small rounded-2-border between bg-surface-muted help-center-name-panel"
                  >
                    <span className="ellipsis medium text-title">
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

          <div className="justify-end flex-gap-2">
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
              <div className="rounded-3-border gap-1-5 p-3-bg-surface-muted grid help-center-panel">
                {LIFECYCLE_STATUSES.map((st, idx) => (
                  <div key={st} className="stack-tight">
                    <div
                      className={cn(
                        'rounded-full h-1-5',
                        idx <= stepIdx ? 'bar-primary' : 'bar-neutral'
                      )}
                    />
                    <div
                      className={cn(
                        'ellipsis text-10px text-semibold',
                        idx <= stepIdx ? 'text-strong' : 'text-faint'
                      )}
                    >
                      {st}
                    </div>
                  </div>
                ))}
              </div>

              {meta.attachments?.length > 0 && (
                <div className="flex-gap-2 wrap">
                  {meta.attachments.map((att) => (
                    <a
                      key={att.id}
                      href={att.dataUrl}
                      download={att.name}
                      className="inline-row text-small gap-1-5 text-body-2 bg-surface-subtle help-center-name-link"
                    >
                      <FileText className="icon-sm" />
                      {att.name}
                    </a>
                  ))}
                </div>
              )}

              {/* Conversation History (Change 55) */}
              <div className="stack-xs overflow-y-auto rounded-3-border p-3-bg-surface-muted help-center-conversation-history-panel">
                <div className="row text-small gap-1-5 text-semibold text-body-2 help-center-conversation-history-row">
                  <MessageSquare className="icon-sm text-primary" />
                  Conversation History
                </div>
                {visibleMessages.length === 0 ? (
                  <p className="text-small text-muted">No messages yet.</p>
                ) : (
                  visibleMessages.map((m) => (
                    <div key={m.id} className="stack-tight text-small rounded-2-border p-2-5 bg-surface">
                      <div className="text-11px text-muted between flex">
                        <strong className="text-title">{m.sender}</strong>
                        <span>{m.createdAt}</span>
                      </div>
                      <div className="text-body-2">{m.body}</div>
                    </div>
                  ))
                )}
              </div>

              {/* Resolution Confirmation & Reopen + Rating (Change 58) */}
              {selectedTicket.status === 'Resolved' && (
                <div className="stack-sm p-4 bg-success-50 rounded-3 border-success-200">
                  <div className="text-small bold help-center-support-marked-ticket-text">
                    Support marked this ticket as Resolved. Confirm resolution or reopen if the issue persists.
                  </div>
                  <div className="row gap-1-5">
                    <span className="text-small mr-1 help-center-rate-support-label">Rate Support:</span>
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
                  <div className="flex-gap-2 wrap">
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
                <div className="row text-small rounded-3-border between bg-surface-muted-body help-center-closed-rating-panel">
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
                <form onSubmit={handleSendReply} className="row gap-2">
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
