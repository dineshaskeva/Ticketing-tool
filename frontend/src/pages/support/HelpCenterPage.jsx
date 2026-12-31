import { useMemo, useState } from 'react'
import { Headphones, Plus, Search } from 'lucide-react'
import { Badge, Button, Input, Select } from '@/components/elements'
import { useDispatch, useSelector, useStore } from 'react-redux'
import {
  addSupportTicket,
  addSupportTicketReply,
  updateSupportTicketStatus,
} from '@/redux/slices/platformSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { safeRead, safeWrite, STORAGE_KEYS } from '@/store/storageService'
import {
  getAllowedAttachmentExts,
  getSupportLifecycleStatuses,
  getSupportSubcategories,
} from '@/utils/entities/helpCenterUtils'
import { RaiseSupportTicketModal } from '@/components/modals/support/RaiseSupportTicketModal'
import { SupportTicketModal } from '@/components/modals/support/SupportTicketModal'

const SUBCATEGORIES = getSupportSubcategories()

const LIFECYCLE_STATUSES = getSupportLifecycleStatuses()

const ALLOWED_ATTACHMENT_EXTS = getAllowedAttachmentExts()
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024

const loadTicketMeta = () => safeRead(STORAGE_KEYS.SUPPORT_TICKET_META, {})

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
      safeWrite(STORAGE_KEYS.SUPPORT_TICKET_META, next)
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
        <Select
          bare
          size="small"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {LIFECYCLE_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select
          bare
          size="small"
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>
          {Object.keys(SUBCATEGORIES).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        <Select
          bare
          size="small"
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="all">All Priorities</option>
          <option value="HIGH">HIGH</option>
          <option value="MEDIUM">MEDIUM</option>
          <option value="LOW">LOW</option>
        </Select>
        <Input
          bare
          size="small"
          type="date"
          aria-label="Filter by submission date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
        />
        {(statusFilter !== 'all' || categoryFilter !== 'all' || priorityFilter !== 'all' || dateFilter) && (
          <Button
            variant="plain"
            onClick={() => {
              setStatusFilter('all')
              setCategoryFilter('all')
              setPriorityFilter('all')
              setDateFilter('')
            }}
            className="text-small medium clickable text-danger-600 push-right help-center-clear-filters-button"
          >
            Clear Filters
          </Button>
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
            <Input
              bare
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your platform support tickets..."
              className="full-width-pl-9"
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
                <Button
                  key={tk.id}
                  variant="plain"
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
                </Button>
              )
            })}
          </div>
        )}
      </div>

      {/* Raise Platform Support Ticket Modal (Changes 53 & 54) */}
      <RaiseSupportTicketModal
        raiseOpen={raiseOpen}
        setRaiseOpen={setRaiseOpen}
        subject={subject}
        setSubject={setSubject}
        category={category}
        setCategory={setCategory}
        subcategory={subcategory}
        setSubcategory={setSubcategory}
        priority={priority}
        setPriority={setPriority}
        description={description}
        setDescription={setDescription}
        attachments={attachments}
        setAttachments={setAttachments}
        attachError={attachError}
        handleAttachmentSelect={handleAttachmentSelect}
        handleCreate={handleCreate}
      />

      {/* Support Ticket Detail View Modal (Changes 55, 56, 58) */}
      <SupportTicketModal
        setSelectedTicketId={setSelectedTicketId}
        replyText={replyText}
        setReplyText={setReplyText}
        ratingValue={ratingValue}
        setRatingValue={setRatingValue}
        ratingComment={ratingComment}
        setRatingComment={setRatingComment}
        ticketMeta={ticketMeta}
        selectedTicket={selectedTicket}
        handleSendReply={handleSendReply}
        handleConfirmResolution={handleConfirmResolution}
        handleReopenTicket={handleReopenTicket}
      />
    </div>
  )
}
