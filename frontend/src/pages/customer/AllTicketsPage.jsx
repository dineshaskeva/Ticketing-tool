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
} from '@/components/ui'
import { SOURCE_LABELS } from '@/services/ticketService'
import { useAuthStore } from '@/store/authStore'
import { useTicketStore } from '@/store/ticketStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'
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
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentUser = useAuthStore((s) => s.currentUser)
  const tickets = useTicketStore((s) => s.tickets)
  const messages = useTicketStore((s) => s.messages)
  const activityLog = useTicketStore((s) => s.activityLog)
  const addMessage = useTicketStore((s) => s.addMessage)
  const addAttachment = useTicketStore((s) => s.addAttachment)
  const customerApproveReview = useTicketStore((s) => s.customerApproveReview)
  const customerNotFixed = useTicketStore((s) => s.customerNotFixed)
  const reopenTicket = useTicketStore((s) => s.reopenTicket)
  const deleteTicket = useTicketStore((s) => s.deleteTicket)
  const users = useUserStore((s) => s.users)
  const addToast = useToastStore((s) => s.addToast)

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
    addMessage(activeTicket.id, {
      body: replyText,
      type: 'public',
      senderId: currentUser.id,
    })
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
    if (parsed.length > 0) addAttachment(activeTicket.id, parsed)
  }

  const handleConfirmReopen = () => {
    if (!reopenReason.trim()) {
      setReopenError('Please enter a reason.')
      return
    }
    const res =
      reopenMode === 'not_fixed'
        ? customerNotFixed(activeTicket.id, reopenReason, currentUser)
        : reopenTicket(activeTicket.id, reopenReason, currentUser)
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
      <div className="all-tickets-new-box">
        {/* Left Ticket Selector Rail (Image 5 left column) */}
        <div className="all-tickets-column">
          <div className="all-tickets-bar">
            <div className="row">
              <button
                type="button"
                onClick={handleBackToList}
                aria-label="Back to All Tickets"
                className="all-tickets-back-tickets-button"
              >
                <ArrowLeft className="icon-md" />
              </button>
              <Star className="all-tickets-star-icon" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter ticket list"
                className="all-tickets-filter-ticket-list-select"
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

          <div className="all-tickets-stack">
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
                    'all-tickets-open-ticket-button',
                    isSelected
                      ? 'all-tickets-open-ticket-button-selected'
                      : 'choice-idle'
                  )}
                >
                  <div className="bar-top">
                    <div className="all-tickets-title-text">
                      {t.title}
                    </div>
                    <Avatar name={t.customerName || currentUser?.name} size="xs" />
                  </div>
                  <div className="all-tickets-id-row">
                    <span className="all-tickets-id-label">{t.id}</span>
                    <span>•</span>
                    <span>{t.department || t.category}</span>
                    <span>•</span>
                    <span>{formatDate(t.createdAt)}</span>
                  </div>
                  {(t.dueDate || t.slaDeadline) && (
                    <div className="all-tickets-due-row">
                      <Hourglass className="icon-xs" />
                      <span>Due {formatDateTime(t.dueDate || t.slaDeadline)}</span>
                    </div>
                  )}
                  <div className="all-tickets-label-bar">
                    <Badge tone={tMeta.tone} dot>
                      {tMeta.label}
                    </Badge>
                    <div className="all-tickets-msg-count-row">
                      <TIcon className="icon-sm" />
                      <span className="all-tickets-msg-count-label">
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
        <div className="content-column">
          {/* Ticket Top Header + Live Timer */}
          <div className="all-tickets-title-bar">
            <div className="stack-tight-shrink">
              <div className="row-md">
                <ChannelIcon className="all-tickets-channel-icon" />
                <h1 className="all-tickets-title">
                  {activeTicket.title}
                </h1>
              </div>
              <div className="all-tickets-id-row-2">
                <span className="all-tickets-id-label-2">
                  {activeTicket.id}
                </span>
                <span>•</span>
                <span>{activeTicket.department || activeTicket.category}</span>
                <span>•</span>
                <span>{formatDateTime(activeTicket.createdAt)}</span>
              </div>
            </div>

            <div className="row-fixed">
              <Badge tone={statusMeta.tone} dot>
                {statusMeta.label}
              </Badge>
              <Dropdown
                align="right"
                trigger={
                  <button
                    type="button"
                    aria-label="Ticket options"
                    className="all-tickets-ticket-options-button"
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
                      addToast({ title: 'Ticket ID copied', message: activeTicket.id, type: 'info' })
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
          <div className="all-tickets-row">
            {WORKSPACE_TABS.map((tab) => {
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    'all-tickets-active-tab-button',
                    active
                      ? 'all-tickets-active-tab-button-active'
                      : 'tab-idle'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* Active Tab Content */}
          <div className="all-tickets-block">
            {activeTab === 'conversation' && (
              <div className="stack-md">
                <div className="all-tickets-stack-2">
                  {activeMessages.length === 0 ? (
                    <div className="all-tickets-messages-yet-send-text">
                      No messages yet. Send a message below to chat with our support team.
                    </div>
                  ) : (
                    activeMessages.map((msg) => {
                      const isMe = msg.senderId === currentUser?.id
                      if (msg.type === 'system') {
                        return (
                          <div key={msg.id} className="all-tickets-body-row">
                            <span className="all-tickets-body-label">
                              {msg.body} · {formatRelativeTime(msg.createdAt)}
                            </span>
                          </div>
                        )
                      }
                      const senderName = getSenderName(msg.senderId)
                      return (
                        <div
                          key={msg.id}
                          className={cn('row-top', isMe && 'all-tickets-you-block-me')}
                        >
                          <Avatar name={senderName} size="sm" />
                          <div
                            className={cn(
                              'all-tickets-you-panel',
                              isMe
                                ? 'fill-primary-outlined'
                                : 'all-tickets-you-panel-not-me'
                            )}
                          >
                            <div className="all-tickets-you-bar">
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
                                  'all-tickets-label',
                                  isMe ? 'all-tickets-label-me' : 'text-faint'
                                )}
                              >
                                {formatRelativeTime(msg.createdAt)}
                              </span>
                            </div>
                            <p className="all-tickets-body-text">{msg.body}</p>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                {activeTicket.status !== 'closed' && (
                  <form
                    onSubmit={handleSendReply}
                    className="all-tickets-send-form"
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
              <div className="all-tickets-classification-stack">
                <div className="all-tickets-classification-card">
                  <div>
                    <div className="text-small-faint">Classification</div>
                    <div className="all-tickets-classification-text">
                      {activeTicket.classification || 'Questions'}
                    </div>
                  </div>
                  <div>
                    <div className="text-small-faint">Due Date</div>
                    <div className="all-tickets-classification-text">
                      {formatDateTime(activeTicket.dueDate || activeTicket.slaDeadline)}
                    </div>
                  </div>
                  <div>
                    <div className="text-small-faint">Department / Category</div>
                    <div className="all-tickets-classification-text">
                      {activeTicket.department || '—'} / {activeTicket.category || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-small-faint">Channel</div>
                    <div className="all-tickets-classification-text">
                      {SOURCE_LABELS[activeTicket.source] || activeTicket.source}
                    </div>
                  </div>
                </div>

                {activeTicket.status === 'resolved' && (
                  <div className="all-tickets-verify-resolution-panel">
                    <h3 className="card-title">Verify Resolution</h3>
                    <p className="text-small-secondary">
                      Approve this fix to complete the ticket, or click Not Fixed to reopen.
                    </p>
                    <div className="all-tickets-approve-fix-row">
                      <Button
                        leftIcon={<CheckCircle2 className="icon-md" />}
                        onClick={() => customerApproveReview(activeTicket.id, currentUser)}
                      >
                        Approve Fix
                      </Button>
                      <Button
                        variant="secondary"
                        leftIcon={<RotateCcw className="icon-md-danger" />}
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
                  <div className="all-tickets-ticket-completed-card">
                    <div>
                      <h3 className="card-title-soft">Ticket Completed</h3>
                      <p className="text-small-muted">Need further assistance? You can reopen it anytime.</p>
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
              <div className="all-tickets-stack-3">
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
                        className="all-tickets-user-name-card"
                      >
                        <div>
                          <div className="text-semibold-strong">{entry.userName}</div>
                          <div className="text-small-muted">{entry.note || 'Work session'}</div>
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
                  <div className="all-tickets-attachments-available-stack">
                    <div className="all-tickets-icon-box">
                      <Paperclip className="icon-2xl" />
                    </div>
                    <h3 className="section-title-soft">
                      No Attachments available
                    </h3>
                    <p className="text-small-muted">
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
                    <div className="align-end">
                      <Button
                        size="sm"
                        leftIcon={<Upload className="icon-sm" />}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Browse Files
                      </Button>
                    </div>
                    <div className="card-grid-tight">
                      {activeTicket.attachments.map((att, idx) => (
                        <div
                          key={att.id || idx}
                          className="all-tickets-name-card"
                        >
                          <FileText className="all-tickets-file-text-icon" />
                          <div className="can-shrink">
                            <div className="all-tickets-name-text">
                              {att.name}
                            </div>
                            <div className="text-small-faint">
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
                  <div className="all-tickets-ticket-status-progression-card">
                    <p className="text-small-muted">
                      Your ticket status progression from submission to completion.
                    </p>
                    <div className="all-tickets-scroll">
                      <div className="all-tickets-bar-2">
                        {activitySteps.map((st, idx) => {
                          const Icon = st.icon
                          const isDone = idx < activeStepIndex
                          const isCurrent = idx === activeStepIndex
                          return (
                            <div key={st.key} className="all-tickets-step-row">
                              <div className="all-tickets-step-column">
                                <div
                                  className={cn(
                                    'all-tickets-icon-box-2',
                                    isCurrent
                                      ? 'all-tickets-icon-box-2-current'
                                      : isDone
                                      ? 'fill-primary-outlined'
                                      : 'step-idle'
                                  )}
                                >
                                  {isDone ? <Check className="icon-lg" /> : <Icon className="icon-lg" />}
                                </div>
                                <span
                                  className={cn(
                                    'all-tickets-step-label',
                                    isCurrent || isDone ? 'text-primary-dark' : 'text-faint'
                                  )}
                                >
                                  {st.step}
                                </span>
                                <span
                                  className={cn(
                                    'all-tickets-label-2',
                                    isCurrent ? 'text-ink' : isDone ? 'text-body' : 'text-faint'
                                  )}
                                >
                                  {st.label}
                                </span>
                              </div>
                              {idx < activitySteps.length - 1 && (
                                <div className="all-tickets-row-2">
                                  <div
                                    className={cn(
                                      'all-tickets-block-2',
                                      idx < activeStepIndex ? 'all-tickets-block-2-active' : 'edge-default'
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
                  <div className="all-tickets-stack-4">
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
                          className="all-tickets-reason-card"
                        >
                          <div className="stack-tight">
                            <div className="text-semibold-strong">{log.action}</div>
                            {log.reason && <div className="text-secondary">{log.reason}</div>}
                          </div>
                          <span className="all-tickets-label-3">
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
                <div className="all-tickets-card">
                  {pagedLogs.length === 0 ? (
                    <EmptyState
                      icon={<History className="icon-xl" />}
                      title="No history recorded yet"
                      description="Status changes and assignments will appear in this timeline."
                    />
                  ) : (
                    <div className="all-tickets-stack-5">
                      {pagedLogs.map((log) => {
                        const actor = getActorBadge(log.actorId)
                        return (
                          <div key={log.id} className="anchor">
                            <span
                              className={cn(
                                'all-tickets-label-4',
                                actor.isStaff ? 'all-tickets-label-4-staff' : 'all-tickets-label-4-not-staff'
                              )}
                            />
                            <div className="wrap-row">
                              <span className="card-title-soft">
                                {log.action}
                              </span>
                              <span
                                className={cn(
                                  'all-tickets-role-label',
                                  actor.isStaff
                                    ? 'all-tickets-role-label-staff'
                                    : 'tone-neutral'
                                )}
                              >
                                {actor.roleLabel}
                              </span>
                            </div>
                            <div className="text-small-muted-spaced">
                              {formatDateTime(log.createdAt)} · by {actor.name}
                            </div>
                            {(log.reason || (log.from && log.to)) && (
                              <div className="all-tickets-text">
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
                    <div className="all-tickets-actions">
                      <button
                        type="button"
                        disabled={safePage === 1}
                        onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                        aria-label="Previous history page"
                        className="all-tickets-previous-history-page-button"
                      >
                        <ChevronLeft className="icon-md" />
                      </button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setHistoryPage(pageNum)}
                          className={cn(
                            'all-tickets-history-page-button',
                            pageNum === safePage
                              ? 'all-tickets-history-page-button-page-num'
                              : 'all-tickets-history-page-button-not-page-num'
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
                        className="all-tickets-previous-history-page-button"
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
              deleteTicket(confirmDeleteTicket.id)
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
        <div className="all-tickets-bar-3">
          <div className="wrap-row-lg">
            <Star className="all-tickets-star-icon" />
            <div className="all-tickets-row-3">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter tickets view"
                className="all-tickets-filter-tickets-view-select"
              >
                <option value="all">
                  All Tickets ({String(myTickets.length).padStart(2, '0')})
                </option>
                <option value="open">Open</option>
                <option value="review">Review</option>
                <option value="complete">Complete</option>
              </select>
              <ChevronDown className="all-tickets-chevron-down-icon" />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort tickets"
              className="all-tickets-sort-tickets-select"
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

          <div className="row-md">
            <span className="all-tickets-total-count-label">
              Total Count: {filteredTickets.length}
            </span>
            <span className="all-tickets-classic-view-label">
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
                  className="all-tickets-open-ticket-column"
                >
                  <div className="all-tickets-title-row">
                    <div className="all-tickets-icon-box-3">
                      <Icon className="icon-lg" />
                    </div>
                    <div className="stack-tight-shrink">
                      <h2 className="all-tickets-title-heading">
                        {ticket.title}
                      </h2>
                      <div className="all-tickets-id-row-2">
                        <span className="all-tickets-id-label-3">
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
                            <span className="all-tickets-label-5">
                              <Hourglass className="icon-sm" />
                              {formatDateTime(ticket.dueDate || ticket.slaDeadline)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className="all-tickets-label-row"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      className="clickable"
                    >
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </button>
                    <span className="all-tickets-msg-count-label-2">
                      <Eye className="icon-sm-faint" />
                      {msgCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenTicket(ticket.id)}
                      aria-label={`Open ${ticket.id} conversation`}
                      className="all-tickets-open-ticket-button-2"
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
