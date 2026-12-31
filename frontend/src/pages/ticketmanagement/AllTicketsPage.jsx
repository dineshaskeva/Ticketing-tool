import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Eye,
  FileText,
  Globe,
  History,
  Hourglass,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquare,
  MoreVertical,
  Paperclip,
  Phone,
  Plus,
  RotateCcw,
  Send,
  Star,
  Ticket,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  Modal,
  SearchInput,
  Skeleton,
  Textarea,
} from '@/components/elements'
import { SOURCE_LABELS } from '@/services/ticketService'
import { useDispatch, useSelector } from 'react-redux'
import {
  addAttachment,
  addMessage,
  customerApproveReview,
  customerNotFixed,
  deleteTicket,
  reopenTicket,
} from '@/redux/slices/ticketsSlice'
import { addToast } from '@/redux/slices/toastsSlice'
import { cn } from '@/utils/helpers/cn'
import { formatDate, formatDateTime, formatRelativeTime } from '@/utils/helpers/formatters'

const CHANNEL_ICON = {
  web: Globe,
  phone: Phone,
  whatsapp: MessageCircle,
  email: Mail,
}

const WORKSPACE_TABS = [
  { key: 'conversation', label: 'CONVERSATION', icon: MessageSquare },
  { key: 'resolution', label: 'RESOLUTION', icon: CheckCircle2 },
  { key: 'attachment', label: 'ATTACHMENT', icon: Paperclip },
  { key: 'activity', label: 'ACTIVITY', icon: Activity },
  { key: 'history', label: 'HISTORY', icon: History },
]

function getCustomerStatusMeta(status) {
  if (status === 'resolved') return { label: 'Review', tone: 'indigo' }
  if (status === 'closed') return { label: 'Complete', tone: 'emerald' }
  return { label: 'Open', tone: 'blue' }
}

export default function AllTicketsPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useSelector((s) => s.auth.currentUser)
  const tickets = useSelector((s) => s.tickets.tickets)
  const messages = useSelector((s) => s.tickets.messages)
  const activityLog = useSelector((s) => s.tickets.activityLog)
  const users = useSelector((s) => s.users.users)

  const fileInputRef = useRef(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(() => searchParams.get('ticket') || null)
  const [activeTab, setActiveTab] = useState('conversation')
  const [replyText, setReplyText] = useState('')
  const [historyPage, setHistoryPage] = useState(1)

  // Reopen / Not Fixed Modal
  const [reopenOpen, setReopenOpen] = useState(false)
  const [reopenMode, setReopenMode] = useState('reopen')
  const [reopenReason, setReopenReason] = useState('')
  const [reopenError, setReopenError] = useState('')
  const [confirmDeleteTicket, setConfirmDeleteTicket] = useState(null)

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const qTicket = searchParams.get('ticket')
    if (qTicket) {
      setSelectedId(qTicket)
      setHistoryPage(1)
    }
  }, [searchParams])

  const myTickets = useMemo(
    () =>
      tickets.filter(
        (t) =>
          t.companyId === currentUser?.companyId &&
          t.customerId === currentUser?.id
      ),
    [tickets, currentUser]
  )

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = myTickets.filter((t) => {
      if (filter === 'open' && ['resolved', 'closed'].includes(t.status)) return false
      if (filter === 'review' && t.status !== 'resolved') return false
      if (filter === 'complete' && t.status !== 'closed') return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.category || '').toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'due') {
        const da = new Date(a.dueDate || a.slaDeadline || a.createdAt).getTime()
        const db = new Date(b.dueDate || b.slaDeadline || b.createdAt).getTime()
        return da - db
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [myTickets, filter, sortBy, search])

  const activeTicket = useMemo(
    () => myTickets.find((t) => t.id === selectedId) || null,
    [myTickets, selectedId]
  )

  const activeMessages = useMemo(() => {
    if (!activeTicket) return []
    return messages.filter((m) => m.ticketId === activeTicket.id && m.type !== 'internal')
  }, [messages, activeTicket])

  const activeLogs = useMemo(() => {
    if (!activeTicket) return []
    return activityLog
      .filter((a) => a.ticketId === activeTicket.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }, [activityLog, activeTicket])

  const getSenderName = (senderId) => {
    if (senderId === 'system') return 'AskEva System'
    return users.find((u) => u.id === senderId)?.name || 'Support Specialist'
  }

  const getActorBadge = (actorId) => {
    if (!actorId || actorId === 'system') {
      return { name: 'AskEva System', roleLabel: 'Ticket', isStaff: false }
    }
    const u = users.find((x) => x.id === actorId)
    if (!u) return { name: 'Support', roleLabel: 'Ticket', isStaff: false }
    if (u.role === 'customer') return { name: u.name, roleLabel: 'Ticket', isStaff: false }
    if (u.role === 'agent') return { name: u.name, roleLabel: 'Agent', isStaff: true }
    if (u.role === 'tl' || u.role === 'manager') return { name: u.name, roleLabel: 'Team Lead', isStaff: true }
    return { name: u.name, roleLabel: 'Support Admin', isStaff: true }
  }

  const getMessageCount = (ticketId) =>
    messages.filter((m) => m.ticketId === ticketId && m.type !== 'internal').length

  const handleOpenTicket = (ticketId) => {
    setSelectedId(ticketId)
    setActiveTab('conversation')
    setHistoryPage(1)
    setSearchParams({ ticket: ticketId }, { replace: true })
  }

  const handleBackToList = () => {
    setSelectedId(null)
    if (searchParams.has('ticket')) {
      searchParams.delete('ticket')
      setSearchParams(searchParams, { replace: true })
    }
  }

  const handleSendReply = (e) => {
    e.preventDefault()
    if (!activeTicket || !replyText.trim()) return
    dispatch(addMessage(activeTicket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    }))
    setReplyText('')
  }

  const handleAttachBrowse = (fileList) => {
    if (!activeTicket) return
    const parsed = Array.from(fileList || []).map((f, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
      previewUrl: f.type?.startsWith('image/') ? URL.createObjectURL(f) : null,
    }))
    if (parsed.length > 0) dispatch(addAttachment(activeTicket.id, parsed))
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please enter a reason.')
      return
    }
    const res =
      reopenMode === 'not_fixed'
        ? dispatch(customerNotFixed(activeTicket.id, reopenReason, currentUser))
        : dispatch(reopenTicket(activeTicket.id, reopenReason, currentUser))
    if (res.ok) {
      setReopenOpen(false)
      setReopenReason('')
      setReopenError('')
    } else {
      setReopenError(res.error)
    }
  }

  if (loading) {
    return (
      <div className="stack-md">
        <Skeleton className="all-tickets-skeleton" />
        <Skeleton className="all-tickets-skeleton-2" />
      </div>
    )
  }

  // IMAGE 5: Split-Pane Ticket Workspace View when a ticket is clicked
  if (activeTicket) {
    const ChannelIcon = CHANNEL_ICON[activeTicket.source] || Globe
    const statusMeta = getCustomerStatusMeta(activeTicket.status)
    return (
      <div className="table-card-small stack-column all-tickets-new-box">
        {/* Left Ticket Selector Rail (Image 5 left column) */}
        <div className="border-border full-width stack-column keep-size all-tickets-column">
          <div className="row border-bottom between gap-2 bg-surface all-tickets-bar">
            <div className="row gap-2">
              <button
                type="button"
                onClick={handleBackToList}
                aria-label="Back to All Tickets"
                className="row rounded-2-border size-8 text-secondary clickable all-tickets-back-tickets-button"
              >
                <ArrowLeft className="icon-md" />
              </button>
              <Star className="icon-md star-filled" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter ticket list"
                className="card-title-soft clickable focus-no-outline all-tickets-filter-ticket-list-select"
              >
                <option value="all">All Tickets ({myTickets.length})</option>
                <option value="open">Open</option>
                <option value="review">Review</option>
                <option value="complete">Complete</option>
              </select>
            </div>
            <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={() => navigate('/customer/raise')}>
              New
            </Button>
          </div>

          <div className="overflow-y-auto stack-sm-tight p-3 all-tickets-stack">
            {filteredTickets.map((t) => {
              const isSelected = t.id === activeTicket.id
              const tMeta = getCustomerStatusMeta(t.status)
              const TIcon = CHANNEL_ICON[t.source] || Globe
              const msgCount = getMessageCount(t.id)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleOpenTicket(t.id)}
                  className={cn(
                    'stack-xs smooth-all-p-3-5-outlined-rounded-3 full-width clickable',
                    isSelected
                      ? 'border-secondary shadow all-tickets-open-ticket-button-selected'
                      : 'choice-idle'
                  )}
                >
                  <div className="row-top between gap-2">
                    <div className="card-title-soft overflow-hidden all-tickets-title-text">
                      {t.title}
                    </div>
                    <Avatar name={t.customerName || currentUser?.name} size="xs" />
                  </div>
                  <div className="row text-11px text-muted gap-1-5 wrap">
                    <span className="mono-semibold-primary-dark">{t.id}</span>
                    <span>•</span>
                    <span>{t.department || t.category}</span>
                    <span>•</span>
                    <span>{formatDate(t.createdAt)}</span>
                  </div>
                  {(t.dueDate || t.slaDeadline) && (
                    <div className="row text-11px gap-1-danger-600">
                      <Hourglass className="icon-xs" />
                      <span>Due {formatDateTime(t.dueDate || t.slaDeadline)}</span>
                    </div>
                  )}
                  <div className="row between pad-top">
                    <Badge tone={tMeta.tone} dot>
                      {tMeta.label}
                    </Badge>
                    <div className="row text-small text-faint gap-2">
                      <TIcon className="icon-sm" />
                      <span className="inline-row tabular gap-0-5">
                        <MessageSquare className="icon-xs" />
                        {msgCount}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right Tabbed Detail Area (Image 5 right pane) */}
        <div className="fill-shrink stack-column">
          {/* Ticket Top Header + Live Timer */}
          <div className="row-top border-bottom p-4x6 between gap-3 all-tickets-title-bar">
            <div className="stack-tight can-shrink">
              <div className="row gap-2-5">
                <ChannelIcon className="all-tickets-channel-icon" />
                <h1 className="text-xl ellipsis bold text-strong-2">
                  {activeTicket.title}
                </h1>
              </div>
              <div className="row text-small text-muted wrap-gap-2">
                <span className="text-semibold text-body-2 bg-surface-subtle code-text p-0-5x2 all-tickets-id-label-2">
                  {activeTicket.id}
                </span>
                <span>•</span>
                <span>{activeTicket.department || activeTicket.category}</span>
                <span>•</span>
                <span>{formatDateTime(activeTicket.createdAt)}</span>
              </div>
            </div>

            <div className="row no-shrink-gap-2">
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              <Dropdown
                align="right"
                trigger={
                  <button
                    type="button"
                    aria-label="Ticket options"
                    className="inline-row rounded-2-border size-8 text-secondary clickable all-tickets-ticket-options-button"
                  >
                    <MoreVertical className="icon-md" />
                  </button>
                }
                items={[
                  {
                    key: 'copy',
                    label: 'Copy Ticket ID',
                    icon: <Copy className="icon-sm" />,
                    onClick: () => {
                      navigator.clipboard?.writeText(activeTicket.id)
                      dispatch(addToast({ title: 'Ticket ID copied', message: activeTicket.id, type: 'info' }))
                    },
                  },
                  { divider: true },
                  {
                    key: 'delete',
                    label: 'Delete Ticket',
                    icon: <Trash2 className="icon-sm" />,
                    danger: true,
                    onClick: () => setConfirmDeleteTicket(activeTicket),
                  },
                ]}
              />
            </div>
          </div>

          {/* Horizontal Sub-Navigation Tabs (Image 5) */}
          <div className="row border-bottom table-scroll bg-surface gap-1 all-tickets-row">
            {WORKSPACE_TABS.map((tab) => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'text-small nowrap bold clickable smooth all-tickets-active-tab-button',
                    active
                      ? 'text-primary-dark all-tickets-active-tab-button-active'
                      : 'tab-idle'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Active Tab Content */}
          <div className="overflow-y-auto fill-space p-6 all-tickets-block">
            {activeTab === 'conversation' && (
              <div className="stack-md">
                <div className="stack-sm overflow-y-auto all-tickets-stack-2">
                  {activeMessages.length === 0 ? (
                    <div className="text-center-muted text-body pt-10-pb-10">
                      No messages yet. Send a message below to chat with our support team.
                    </div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isMe = msg.senderId === currentUser?.id
                      if (msg.type === 'system') {
                        return (
                          <div key={msg.id} className="flex justify-center">
                            <span className="text-small rounded-full text-secondary bg-surface-subtle border all-tickets-body-label">
                              {msg.body} · {formatRelativeTime(msg.createdAt)}
                            </span>
                          </div>
                        )
                      }
                      const senderName = getSenderName(msg.senderId)
                      return (
                        <div
                          key={msg.id}
                          className={cn('row-top gap-3', isMe && 'all-tickets-you-block-me')}
                        >
                          <Avatar name={senderName} size="sm" />
                          <div
                            className={cn(
                              'text-body rounded-3 data-cell-compact shadow outlined all-tickets-you-panel',
                              isMe
                                ? 'fill-primary-outlined'
                                : 'border-border bg-surface-title'
                            )}
                          >
                            <div className="row between gap-4 mb-1">
                              <span
                                className={cn(
                                  'text-small-semibold',
                                  isMe ? 'all-tickets-you-label-me' : 'text-strong'
                                )}
                              >
                                {isMe ? 'You' : senderName}
                              </span>
                              <span
                                className={cn(
                                  'text-11px',
                                  isMe ? 'all-tickets-label-me' : 'text-faint'
                                )}
                              >
                                {formatRelativeTime(msg.createdAt)}
                              </span>
                            </div>
                            <p className="pre-line">{msg.body}</p>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {activeTicket.status !== 'closed' && (
                  <form
                    onSubmit={handleSendReply}
                    className="gap-3 align-bottom flex border-top all-tickets-send-form"
                  >
                    <div className="fill-space">
                      <Textarea
                        placeholder="Write a reply to support..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        rows={2}
                      />
                    </div>
                    <Button
                      type="submit"
                      disabled={!replyText.trim()}
                      rightIcon={<Send className="icon-md" />}
                    >
                      Send
                    </Button>
                  </form>
                )}
              </div>
            )}

            {activeTab === 'resolution' && (
              <div className="stack-lg max-w-168">
                <div className="grid-1 text-body rounded-3-border gap-4 p-5-bg-surface all-tickets-classification-card">
                  <div>
                    <div className="text-small text-faint">Classification</div>
                    <div className="mt-0-5 text-semibold text-strong-2">
                      {activeTicket.classification || 'Questions'}
                    </div>
                  </div>
                  <div>
                    <div className="text-small text-faint">Due Date</div>
                    <div className="mt-0-5 text-semibold text-strong-2">
                      {formatDateTime(activeTicket.dueDate || activeTicket.slaDeadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-small text-faint">Department / Category</div>
                    <div className="mt-0-5 text-semibold text-strong-2">
                      {activeTicket.department || '—'} / {activeTicket.category || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-small text-faint">Channel</div>
                    <div className="mt-0-5 text-semibold text-strong-2">
                      {SOURCE_LABELS[activeTicket.source] || activeTicket.source}
                    </div>
                  </div>
                </div>

                {activeTicket.status === 'resolved' && (
                  <div className="stack-sm rounded-3 p-5 all-tickets-verify-resolution-panel">
                    <h3 className="text-body bold text-strong-2">Verify Resolution</h3>
                    <p className="text-small text-secondary">
                      Approve this fix to complete the ticket, or click Not Fixed to reopen.
                    </p>
                    <div className="wrap-gap-2-5 flex">
                      <Button
                        leftIcon={<CheckCircle2 className="icon-md" />}
                        onClick={() => dispatch(customerApproveReview(activeTicket.id, currentUser))}
                      >
                        Approve Fix
                      </Button>
                      <Button
                        variant="secondary"
                        leftIcon={<RotateCcw className="icon-md text-danger-600" />}
                        onClick={() => {
                          setReopenMode('not_fixed')
                          setReopenReason('')
                          setReopenError('')
                          setReopenOpen(true)
                        }}
                      >
                        Not Fixed
                      </Button>
                    </div>
                  </div>
                )}

                {activeTicket.status === 'closed' && (
                  <div className="row rounded-3-border between gap-4 p-5-bg-surface">
                    <div>
                      <h3 className="card-title-soft">Ticket Completed</h3>
                      <p className="text-small text-muted">Need further assistance? You can reopen it anytime.</p>
                    </div>
                    <Button
                      variant="secondary"
                      leftIcon={<RotateCcw className="icon-md" />}
                      onClick={() => {
                        setReopenMode('reopen')
                        setReopenReason('')
                        setReopenError('')
                        setReopenOpen(true)
                      }}
                    >
                      Reopen Ticket
                    </Button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'time_entry' && (
              <div className="stack-md max-w-168">
                {(activeTicket.timeEntries || []).length === 0 ? (
                  <EmptyState
                    icon={<Clock className="icon-xl" />}
                    title="No Time Entries recorded"
                    description="Use the live timer in the ticket header to track and save session time."
                  />
                ) : (
                  <div className="stack-sm-tight">
                    {(activeTicket.timeEntries || []).map((entry) => (
                      <div
                        key={entry.id}
                        className="row text-body rounded-3-border between gap-3 all-tickets-user-name-card"
                      >
                        <div>
                          <div className="text-semibold text-strong-2">{entry.userName}</div>
                          <div className="text-small text-muted">{entry.note || 'Work session'}</div>
                        </div>
                        <Badge tone="indigo">{entry.minutes} min</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'attachment' && (
              <div className="stack-md">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  className="is-hidden"
                  onChange={(e) => {
                    handleAttachBrowse(e.target.files)
                    e.target.value = ''
                  }}
                />
                {!activeTicket.attachments?.length ? (
                  <div className="stack-sm text-center pt-12-pb-12">
                    <div className="row text-primary bg-primary-50 justify-center push-right-mr-auto all-tickets-icon-box">
                      <Paperclip className="icon-2xl" />
                    </div>
                    <h3 className="text-large text-semibold text-strong-2">
                      No Attachments available
                    </h3>
                    <p className="text-small text-muted">
                      Upload attachments to add more context to this Ticket.
                    </p>
                    <div className="pad-top">
                      <Button
                        leftIcon={<Upload className="icon-md" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Browse Files
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="stack-md">
                    <div className="justify-end flex">
                      <Button
                        size="sm"
                        leftIcon={<Upload className="icon-sm" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Browse Files
                      </Button>
                    </div>
                    <div className="grid-1 gap-3 card-grid-tight">
                      {activeTicket.attachments.map((att, idx) => (
                        <div
                          key={att.id || idx}
                          className="row rounded-3-border gap-3 p-4 bg-surface"
                        >
                          <FileText className="icon-lg text-primary keep-size" />
                          <div className="can-shrink">
                            <div className="clip-medium-strong text-body">
                              {att.name}
                            </div>
                            <div className="text-small text-faint">
                              {att.size ? `${Math.round(att.size / 1024)} KB` : 'Document'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'activity' && (() => {
              const activeStepIndex =
                activeTicket.status === 'resolved'
                  ? 2
                  : activeTicket.status === 'closed'
                  ? 3
                  : 1
              const activitySteps = [
                { key: 'submitted', step: 'STEP 1', label: 'Submitted', icon: FileText },
                { key: 'open', step: 'STEP 2', label: 'Open', icon: Inbox },
                { key: 'review', step: 'STEP 3', label: 'Review', icon: Eye },
                { key: 'complete', step: 'STEP 4', label: 'Complete', icon: CheckCircle2 },
              ]
              return (
                <div className="stack-xl">
                  {/* Top Horizontal Progress Bar (Image 1 reference) */}
                  <div className="stack-sm rounded-3-border p-5-bg-surface">
                    <p className="text-small text-muted">
                      Your ticket status progression from submission to completion.
                    </p>
                    <div className="table-scroll pb-1">
                      <div className="row-top between pt-2 pl-2-pr-2 all-tickets-bar-2">
                        {activitySteps.map((st, idx) => {
                          const Icon = st.icon
                          const isDone = idx < activeStepIndex
                          const isCurrent = idx === activeStepIndex
                          return (
                            <div key={st.key} className="row-top fill-space">
                              <div className="row full-width column-center">
                                <div
                                  className={cn(
                                    'row rounded-full smooth-all justify-center outlined all-tickets-icon-box-2',
                                    isCurrent
                                      ? 'fill-primary-outlined all-tickets-icon-box-2-current'
                                      : isDone
                                      ? 'fill-primary-outlined'
                                      : 'step-idle'
                                  )}
                                >
                                  {isDone ? <Check className="icon-lg" /> : <Icon className="icon-lg" />}
                                </div>
                                <span
                                  className={cn(
                                    'text-10px bold caps mt-2-5',
                                    isCurrent || isDone ? 'text-primary-dark' : 'text-faint'
                                  )}
                                >
                                  {st.step}
                                </span>
                                <span
                                  className={cn(
                                    'text-small mt-0-5 text-semibold',
                                    isCurrent ? 'text-ink' : isDone ? 'text-body-2' : 'text-faint'
                                  )}
                                >
                                  {st.label}
                                </span>
                              </div>
                              {idx < activitySteps.length - 1 && (
                                <div className="row fill-space all-tickets-row-2">
                                  <div
                                    className={cn(
                                      'full-width all-tickets-block-2',
                                      idx < activeStepIndex ? 'border-secondary' : 'edge-default'
                                    )}
                                  />
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Top-to-Bottom Activity Feed */}
                  <div className="stack-sm max-w-168">
                    {activeLogs.length === 0 ? (
                      <EmptyState
                        icon={<Activity className="icon-xl" />}
                        title="No activity recorded yet"
                        description="Ticket actions appear here from creation to resolution."
                      />
                    ) : (
                      activeLogs.map((log) => (
                        <div
                          key={log.id}
                          className="row-top text-small rounded-3-border between gap-3 all-tickets-reason-card"
                        >
                          <div className="stack-tight">
                            <div className="text-semibold text-strong-2">{log.action}</div>
                            {log.reason && <div className="text-secondary">{log.reason}</div>}
                          </div>
                          <span className="text-faint nowrap">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )
            })()}

            {activeTab === 'history' && (() => {
              const pageSize = 6
              const totalPages = Math.max(1, Math.ceil(activeLogs.length / pageSize))
              const safePage = Math.min(historyPage, totalPages)
              const pagedLogs = activeLogs.slice((safePage - 1) * pageSize, safePage * pageSize)

              return (
                <div className="stack-xl rounded-3-border p-6 bg-surface all-tickets-card">
                  {pagedLogs.length === 0 ? (
                    <EmptyState
                      icon={<History className="icon-xl" />}
                      title="No history recorded yet"
                      description="Status changes and assignments will appear in this timeline."
                    />
                  ) : (
                    <div className="stack-xl ml-2 anchor all-tickets-stack-5">
                      {pagedLogs.map((log) => {
                        const actor = getActorBadge(log.actorId)
                        return (
                          <div key={log.id} className="anchor">
                            <span
                              className={cn(
                                'icon-sm rounded-full bg-surface absolute all-tickets-label-4',
                                actor.isStaff ? 'all-tickets-label-4-staff' : 'border-gray-300'
                              )}
                            />
                            <div className="row wrap-gap-2">
                              <span className="card-title-soft">
                                {log.action}
                              </span>
                              <span
                                className={cn(
                                  'text-11px rounded-full medium p-0-5x2-5',
                                  actor.isStaff
                                    ? 'text-warning-700 bg-warning-50'
                                    : 'tone-neutral'
                                )}
                              >
                                {actor.roleLabel}
                              </span>
                            </div>
                            <div className="text-small text-muted mt-0-5">
                              {formatDateTime(log.createdAt)} · by {actor.name}
                            </div>
                            {(log.reason || (log.from && log.to)) && (
                              <div className="text-small medium mt-1-body">
                                {log.from && log.to ? `${log.from} → ${log.to}` : ''}
                                {log.from && log.to && log.reason ? ' · ' : ''}
                                {log.reason || ''}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {totalPages > 1 && (
                    <div className="row justify-end gap-1-5 pt-2-border-top-light">
                      <button
                        type="button"
                        disabled={safePage === 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        aria-label="Previous history page"
                        className="inline-row size-8 text-secondary clickable rounded-2 all-tickets-previous-history-page-button"
                      >
                        <ChevronLeft className="icon-md" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setHistoryPage(pageNum)}
                          className={cn(
                            'text-small size-8 text-semibold clickable smooth all-tickets-history-page-button',
                            pageNum === safePage
                              ? 'text-sky-600 outlined all-tickets-history-page-button-page-num'
                              : 'text-secondary hover-bg-surface-subtle'
                          )}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safePage === totalPages}
                        onClick={() => setHistoryPage((p) => Math.min(totalPages, p + 1))}
                        aria-label="Next history page"
                        className="inline-row size-8 text-secondary clickable rounded-2 all-tickets-previous-history-page-button"
                      >
                        <ChevronRight className="icon-md" />
                      </button>
                    </div>
                  )}
                </div>
              )
            })()}
          </div>
        </div>

        {/* Reopen / Not Fixed Modal */}
        <Modal
          open={reopenOpen}
          onClose={() => setReopenOpen(false)}
          title={reopenMode === 'not_fixed' ? 'Report Not Fixed' : 'Reopen Ticket'}
          footer={
            <>
              <Button variant="secondary" onClick={() => setReopenOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmReopen}>Confirm</Button>
            </>
          }
        >
          <Textarea
            label="Reason"
            placeholder="Describe what still needs attention..."
            value={reopenReason}
            onChange={(e) => {
              setReopenReason(e.target.value)
              setReopenError('')
            }}
            error={reopenError}
            rows={3}
            required
          />
        </Modal>

        <ConfirmDialog
          open={Boolean(confirmDeleteTicket)}
          onClose={() => setConfirmDeleteTicket(null)}
          onConfirm={() => {
            if (confirmDeleteTicket) {
              dispatch(deleteTicket(confirmDeleteTicket.id))
              setSelectedId(null)
              setConfirmDeleteTicket(null)
            }
          }}
          title="Delete Support Ticket"
          description={
            confirmDeleteTicket
              ? `Permanently delete ${confirmDeleteTicket.id}? This cannot be undone.`
              : ''
          }
          confirmText="Delete Ticket"
          danger
        />
      </div>
    )
  }

  // IMAGE 4: All Tickets Classic List View
  return (
    <div className="stack-md">
      <div className="table-card-small">
        {/* Top Toolbar matching Image 4 */}
        <div className="row border-bottom between gap-3 wrap all-tickets-bar-3">
          <div className="row gap-3 wrap">
            <Star className="icon-md star-filled" />
            <div className="inline-row anchor">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter tickets view"
                className="text-large bold clickable text-strong-2 focus-no-outline all-tickets-filter-tickets-view-select"
              >
                <option value="all">
                  All Tickets ({String(myTickets.length).padStart(2, '0')})
                </option>
                <option value="open">Open</option>
                <option value="review">Review</option>
                <option value="complete">Complete</option>
              </select>
              <ChevronDown className="icon-md text-muted pointer-events-none all-tickets-chevron-down-icon" />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tickets"
              className="input input-sm clickable"
            >
              <option value="newest">Newest Created</option>
              <option value="due">Due Date</option>
            </select>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search tickets..."
              className="all-tickets-search-tickets-search"
            />
          </div>

          <div className="row gap-2-5">
            <span className="text-small text-primary text-semibold">
              Total Count: {filteredTickets.length}
            </span>
            <span className="text-small rounded-2-border medium bg-surface-muted-body all-tickets-classic-view-label">
              Classic View
            </span>
            <Button size="sm" leftIcon={<Plus className="icon-sm" />} onClick={() => navigate('/customer/raise')}>
              Create Ticket
            </Button>
          </div>
        </div>

        {/* Classic List Rows (Image 4) */}
        {filteredTickets.length === 0 ? (
          <div className="all-tickets-block-3">
            <EmptyState
              icon={<Ticket className="icon-xl" />}
              title={myTickets.length === 0 ? 'No tickets yet' : 'No matching tickets'}
              description="Click Create Ticket to log a new support ticket."
              action={
                <Button leftIcon={<Plus className="icon-md" />} onClick={() => navigate('/customer/raise')}>
                  Create Ticket
                </Button>
              }
            />
          </div>
        ) : (
          <div className="divided-list">
            {filteredTickets.map((ticket) => {
              const Icon = CHANNEL_ICON[ticket.source] || Globe
              const meta = getCustomerStatusMeta(ticket.status)
              const msgCount = getMessageCount(ticket.id)
              return (
                <div
                  key={ticket.id}
                  onClick={() => handleOpenTicket(ticket.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleOpenTicket(ticket.id)
                    }
                  }}
                  className="stack-column-gap-4 p-4x6 between hover-bg-primary-50-40 clickable all-tickets-open-ticket-column"
                >
                  <div className="row-top gap-4 can-shrink">
                    <div className="row rounded-full text-secondary keep-size bg-surface all-tickets-icon-box-3">
                      <Icon className="icon-lg" />
                    </div>
                    <div className="stack-tight can-shrink">
                      <h2 className="clip-medium-strong text-large">
                        {ticket.title}
                      </h2>
                      <div className="row text-small text-muted wrap-gap-2">
                        <span className="text-semibold text-body-2 code-text underline all-tickets-id-label-3">
                          {ticket.id}
                        </span>
                        <span>·</span>
                        <span>{ticket.department || ticket.category}</span>
                        {ticket.classification && (
                          <>
                            <span>·</span>
                            <span>{ticket.classification}</span>
                          </>
                        )}
                        <span>·</span>
                        <span className="inline-row-tight">
                          <Clock className="icon-sm-faint" />
                          {formatDate(ticket.createdAt)}
                        </span>
                        {(ticket.dueDate || ticket.slaDeadline) && (
                          <>
                            <span>·</span>
                            <span className="inline-row gap-1-danger-600">
                              <Hourglass className="icon-sm" />
                              {formatDateTime(ticket.dueDate || ticket.slaDeadline)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="row gap-4 keep-size"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      className="clickable"
                    >
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </button>
                    <span className="inline-row text-small text-muted tabular gap-1">
                      <Eye className="icon-sm-faint" />
                      {msgCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      aria-label={`Open ${ticket.id} conversation`}
                      className="text-faint clickable all-tickets-open-ticket-button-2"
                    >
                      <MessageSquare className="icon-md" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
